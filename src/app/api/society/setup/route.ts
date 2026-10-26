import { NextRequest, NextResponse } from 'next/server';
import { executeSocietySetup, SetupPayload } from '@/lib/society/service';
import { adminDb } from '@/lib/firebase/admin';
import { UserRecord } from '@/types/auth';

export async function POST(request: NextRequest) {
  try {
    const adminUid = request.cookies.get('user_uid')?.value;
    if (!adminUid) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    // Verify admin role
    const userDoc = await adminDb.collection('users').doc(adminUid).get();
    if (!userDoc.exists || (userDoc.data() as UserRecord).role !== 'ADMIN') {
      return NextResponse.json({ success: false, error: 'Forbidden. Admin privileges required.' }, { status: 403 });
    }

    const payload: SetupPayload = await request.json();

    // Basic payload validation
    if (!payload.societyInfo?.name) {
      return NextResponse.json({ success: false, error: 'Society name is required' }, { status: 400 });
    }

    if (!payload.structure?.categories || payload.structure.categories.length === 0) {
      return NextResponse.json({ success: false, error: 'At least one maintenance category is required' }, { status: 400 });
    }

    if (!payload.flats || payload.flats.length === 0) {
      return NextResponse.json({ success: false, error: 'At least one flat is required' }, { status: 400 });
    }

    const result = await executeSocietySetup(payload, adminUid);

    if (!result.success) {
      return NextResponse.json({ success: false, error: result.error }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error('Setup execution error:', err);
    return NextResponse.json({ success: false, error: err.message || 'Server error' }, { status: 500 });
  }
}
