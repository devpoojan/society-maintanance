import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth/server';
import { getActiveAdvanceCredits } from '@/lib/payments/service';
import { adminDb } from '@/lib/firebase/admin';

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const flatId = searchParams.get('flatId');

    if (!flatId) {
      return NextResponse.json(
        { success: false, error: 'flatId query parameter is required.' },
        { status: 400 }
      );
    }

    if (user.role === 'MEMBER') {
      const ownershipDoc = await adminDb
        .collection('ownerships')
        .doc(`own_${flatId}_${user.uid}`)
        .get();

      if (!ownershipDoc.exists) {
        return NextResponse.json(
          { success: false, error: 'Forbidden. You do not own this flat.' },
          { status: 403 }
        );
      }
    }

    const advanceCredits = await getActiveAdvanceCredits(flatId);
    return NextResponse.json({ success: true, advanceCredits });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message || 'Server error' }, { status: 500 });
  }
}
