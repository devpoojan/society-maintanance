import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase/admin';
import { UserRecord, SessionUser } from '@/types/auth';

export async function GET(request: NextRequest) {
  try {
    const uid = request.cookies.get('user_uid')?.value;
    if (!uid) {
      return NextResponse.json({ success: false, user: null }, { status: 401 });
    }

    const userDoc = await adminDb.collection('users').doc(uid).get();
    if (!userDoc.exists) {
      return NextResponse.json({ success: false, user: null }, { status: 401 });
    }

    const userData = userDoc.data() as UserRecord;
    if (userData.status !== 'ACTIVE') {
      return NextResponse.json(
        { success: false, user: null, error: 'ACCOUNT_DISABLED' },
        { status: 403 }
      );
    }

    const user: SessionUser = {
      uid: userData.uid,
      fullName: userData.fullName,
      mobileE164: userData.mobileE164,
      email: userData.email,
      role: userData.role,
      status: userData.status,
      preferredLanguage: userData.preferredLanguage,
      mustChangePassword: userData.mustChangePassword,
    };

    return NextResponse.json({ success: true, user });
  } catch (error) {
    console.error('Error fetching session user:', error);
    return NextResponse.json({ success: false, error: 'SERVER_ERROR' }, { status: 500 });
  }
}
