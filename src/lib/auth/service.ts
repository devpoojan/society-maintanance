import { adminAuth, adminDb } from '@/lib/firebase/admin';
import { normalizeMobileToE164 } from './phone';
import { UserRecord, AuthMapping, UserRole, SessionUser } from '@/types/auth';
import { firebaseClientConfig } from '@/lib/firebase/config';

export function getSyntheticEmail(mobileE164: string): string {
  const digits = mobileE164.replace(/\D/g, '');
  return `m_${digits}@auth.society.internal`;
}

/**
 * Creates a new user with mobile number and password, establishing the secure mapping.
 */
export async function createUserWithMobile(params: {
  fullName: string;
  mobile: string;
  password: string;
  role: UserRole;
  email?: string | null;
  preferredLanguage?: 'en' | 'gu';
  mustChangePassword?: boolean;
}): Promise<UserRecord> {
  const mobileE164 = normalizeMobileToE164(params.mobile);
  const syntheticEmail = getSyntheticEmail(mobileE164);
  const mappingRef = adminDb.collection('auth_mappings').doc(mobileE164);

  // Check uniqueness of mobile mapping
  const existingMapping = await mappingRef.get();
  if (existingMapping.exists) {
    throw new Error('This mobile number is already registered.');
  }

  // Create Firebase Auth user
  const authUser = await adminAuth.createUser({
    email: syntheticEmail,
    password: params.password,
    displayName: params.fullName,
  });

  // Assign custom claims for RBAC
  await adminAuth.setCustomUserClaims(authUser.uid, {
    role: params.role,
    mobileE164,
  });

  const now = new Date().toISOString();
  const userRecord: UserRecord = {
    uid: authUser.uid,
    fullName: params.fullName.trim(),
    mobileE164,
    email: params.email?.trim() || null,
    role: params.role,
    status: 'ACTIVE',
    preferredLanguage: params.preferredLanguage || 'en',
    mustChangePassword: params.mustChangePassword || false,
    createdAt: now,
    updatedAt: now,
  };

  const authMapping: AuthMapping = {
    mobileE164,
    uid: authUser.uid,
    syntheticEmail,
    createdAt: now,
  };

  // Persist user record and auth mapping atomically
  const batch = adminDb.batch();
  batch.set(adminDb.collection('users').doc(authUser.uid), userRecord);
  batch.set(mappingRef, authMapping);
  await batch.commit();

  return userRecord;
}

/**
 * Verifies mobile number and password against Firebase Authentication and Firestore account status.
 */
export async function verifyMobileCredentials(
  mobileInput: string,
  passwordInput: string
): Promise<{
  success: boolean;
  user?: SessionUser;
  customToken?: string;
  error?: 'INVALID_CREDENTIALS' | 'ACCOUNT_DISABLED' | 'SERVER_ERROR';
}> {
  try {
    let mobileE164: string;
    try {
      mobileE164 = normalizeMobileToE164(mobileInput);
    } catch {
      return { success: false, error: 'INVALID_CREDENTIALS' };
    }

    const mappingDoc = await adminDb.collection('auth_mappings').doc(mobileE164).get();
    if (!mappingDoc.exists) {
      return { success: false, error: 'INVALID_CREDENTIALS' };
    }

    const mapping = mappingDoc.data() as AuthMapping;

    // Verify password using Firebase Identity Toolkit REST API
    const apiKey = firebaseClientConfig.apiKey;
    const verifyUrl = `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${apiKey}`;

    const res = await fetch(verifyUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: mapping.syntheticEmail,
        password: passwordInput,
        returnSecureToken: true,
      }),
    });

    if (!res.ok) {
      return { success: false, error: 'INVALID_CREDENTIALS' };
    }

    // Retrieve and verify user record from Firestore
    const userDoc = await adminDb.collection('users').doc(mapping.uid).get();
    if (!userDoc.exists) {
      return { success: false, error: 'INVALID_CREDENTIALS' };
    }

    const user = userDoc.data() as UserRecord;

    if (user.status !== 'ACTIVE') {
      return { success: false, error: 'ACCOUNT_DISABLED' };
    }

    // Create custom authentication token
    const customToken = await adminAuth.createCustomToken(user.uid, {
      role: user.role,
      mobileE164: user.mobileE164,
    });

    const sessionUser: SessionUser = {
      uid: user.uid,
      fullName: user.fullName,
      mobileE164: user.mobileE164,
      email: user.email,
      role: user.role,
      status: user.status,
      preferredLanguage: user.preferredLanguage,
      mustChangePassword: user.mustChangePassword,
    };

    return {
      success: true,
      user: sessionUser,
      customToken,
    };
  } catch (error) {
    console.error('Error verifying mobile credentials:', error);
    return { success: false, error: 'SERVER_ERROR' };
  }
}

/**
 * Disables an Admin account while enforcing:
 * 1. An Admin cannot disable their own account.
 * 2. The last active Admin cannot be disabled.
 */
export async function disableAdminAccount(
  currentAdminUid: string,
  targetAdminUid: string
): Promise<{ success: boolean; error?: string }> {
  if (currentAdminUid === targetAdminUid) {
    return { success: false, error: 'Administrators cannot disable their own account.' };
  }

  const targetDoc = await adminDb.collection('users').doc(targetAdminUid).get();
  if (!targetDoc.exists) {
    return { success: false, error: 'Admin account not found.' };
  }

  const targetUser = targetDoc.data() as UserRecord;
  if (targetUser.role !== 'ADMIN') {
    return { success: false, error: 'Target user is not an administrator.' };
  }

  // Count active Admins
  const activeAdminsSnapshot = await adminDb
    .collection('users')
    .where('role', '==', 'ADMIN')
    .where('status', '==', 'ACTIVE')
    .get();

  if (activeAdminsSnapshot.size <= 1) {
    return {
      success: false,
      error: 'Cannot disable the final active administrator. At least one active Admin must always remain.',
    };
  }

  // Disable in Firestore and Firebase Auth
  const now = new Date().toISOString();
  await adminDb.collection('users').doc(targetAdminUid).update({
    status: 'DISABLED',
    updatedAt: now,
  });

  await adminAuth.updateUser(targetAdminUid, { disabled: true });

  return { success: true };
}

/**
 * Admin-assisted password reset with mandatory password change flag.
 */
export async function adminResetMemberPassword(
  adminUid: string,
  targetUid: string,
  tempPassword: string
): Promise<{ success: boolean; error?: string }> {
  const adminDoc = await adminDb.collection('users').doc(adminUid).get();
  if (!adminDoc.exists || (adminDoc.data() as UserRecord).role !== 'ADMIN') {
    return { success: false, error: 'Unauthorized. Admin privileges required.' };
  }

  const targetDoc = await adminDb.collection('users').doc(targetUid).get();
  if (!targetDoc.exists) {
    return { success: false, error: 'User account not found.' };
  }

  await adminAuth.updateUser(targetUid, { password: tempPassword });

  const now = new Date().toISOString();
  await adminDb.collection('users').doc(targetUid).update({
    mustChangePassword: true,
    updatedAt: now,
  });

  return { success: true };
}
