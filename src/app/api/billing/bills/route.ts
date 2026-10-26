import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth/server';
import { getMaintenanceBills } from '@/lib/billing/generator';
import { adminDb } from '@/lib/firebase/admin';
import { BillStatus } from '@/types/billing';

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const flatIdParam = searchParams.get('flatId') || undefined;
    const billingPeriodParam = searchParams.get('billingPeriod') || undefined;
    const statusParam = (searchParams.get('status') as BillStatus) || undefined;
    const limitParam = searchParams.get('limit') ? parseInt(searchParams.get('limit')!, 10) : undefined;

    if (user.role === 'MEMBER') {
      // Find all flats owned by this member
      const ownershipsSnap = await adminDb
        .collection('ownerships')
        .where('memberUid', '==', user.uid)
        .where('status', '==', 'ACTIVE')
        .get();

      const memberFlatIds = new Set(ownershipsSnap.docs.map((d) => d.data().flatId));

      // IDOR Protection: If member requested a specific flat, verify ownership
      if (flatIdParam && !memberFlatIds.has(flatIdParam)) {
        return NextResponse.json(
          { success: false, error: 'Forbidden. You do not have permission to view bills for this flat.' },
          { status: 403 }
        );
      }

      // If no flat specified, fetch bills for all their flats
      if (memberFlatIds.size === 0) {
        return NextResponse.json({ success: true, bills: [] });
      }

      const allMemberBills = [];
      const targetFlats = flatIdParam ? [flatIdParam] : Array.from(memberFlatIds);

      for (const fId of targetFlats) {
        const bills = await getMaintenanceBills({
          flatId: fId,
          billingPeriod: billingPeriodParam,
          status: statusParam,
          limit: limitParam || 100,
        });
        allMemberBills.push(...bills);
      }

      return NextResponse.json({ success: true, bills: allMemberBills });
    }

    // Admin user: Can query any flat or all flats
    const bills = await getMaintenanceBills({
      flatId: flatIdParam,
      billingPeriod: billingPeriodParam,
      status: statusParam,
      limit: limitParam || 200,
    });

    return NextResponse.json({ success: true, bills });
  } catch (err: any) {
    console.error('Error fetching maintenance bills:', err);
    return NextResponse.json({ success: false, error: err.message || 'Server error' }, { status: 500 });
  }
}
