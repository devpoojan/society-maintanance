import { NextRequest } from 'next/server';
import { adminDb } from '@/lib/firebase/admin';
import { UserRecord } from '@/types/auth';

/**
 * Extracts and verifies the authenticated user from request cookies.
 */
export async function getAuthenticatedUser(request: NextRequest): Promise<UserRecord | null> {
  const uid = request.cookies.get('user_uid')?.value;
  if (!uid) {
    return null;
  }

  const userDoc = await adminDb.collection('users').doc(uid).get();
  if (!userDoc.exists) {
    return null;
  }

  const user = userDoc.data() as UserRecord;
  if (user.status !== 'ACTIVE') {
    return null;
  }

  return user;
}

/**
 * Ensures the requesting user is an active Administrator.
 * Throws an error with HTTP status attached if unauthorized or forbidden.
 */
export async function requireAdminUser(request: NextRequest): Promise<UserRecord> {
  const user = await getAuthenticatedUser(request);
  if (!user) {
    const error: any = new Error('Unauthorized');
    error.status = 401;
    throw error;
  }

  if (user.role !== 'ADMIN') {
    const error: any = new Error('Forbidden. Admin privileges required.');
    error.status = 403;
    throw error;
  }

  return user;
}
