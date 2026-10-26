import { NextRequest, NextResponse } from 'next/server';
import { requireAdminUser, getAuthenticatedUser } from '@/lib/auth/server';
import { postPayment, getPayments } from '@/lib/payments/service';
import { adminDb } from '@/lib/firebase/admin';

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const flatId = searchParams.get('flatId') || undefined;
    const status = (searchParams.get('status') as 'POSTED' | 'REVERSED') || undefined;
    const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!, 10) : undefined;

    if (user.role === 'MEMBER') {
      const ownershipsSnap = await adminDb
        .collection('ownerships')
        .where('memberUid', '==', user.uid)
        .where('status', '==', 'ACTIVE')
        .get();

      const memberFlatIds = new Set(ownershipsSnap.docs.map((d) => d.data().flatId));

      if (flatId && !memberFlatIds.has(flatId)) {
        return NextResponse.json(
          { success: false, error: 'Forbidden. You cannot view payments for this flat.' },
          { status: 403 }
        );
      }

      if (memberFlatIds.size === 0) {
        return NextResponse.json({ success: true, payments: [] });
      }

      const allMemberPayments = [];
      const targetFlats = flatId ? [flatId] : Array.from(memberFlatIds);

      for (const fId of targetFlats) {
        const payments = await getPayments({ flatId: fId, status, limit: limit || 100 });
        allMemberPayments.push(...payments);
      }

      return NextResponse.json({ success: true, payments: allMemberPayments });
    }

    const payments = await getPayments({ flatId, status, limit });
    return NextResponse.json({ success: true, payments });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message || 'Server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const adminUser = await requireAdminUser(request);
    const body = await request.json();

    const {
      flatId,
      amountPaise,
      paymentDate,
      paymentMode,
      referenceNumber,
      notes,
      allocations,
      idempotencyKey,
    } = body;

    if (!flatId || typeof amountPaise !== 'number' || amountPaise <= 0 || !paymentDate || !paymentMode) {
      return NextResponse.json(
        {
          success: false,
          error: 'Missing or invalid fields: flatId, amountPaise (positive integer), paymentDate, paymentMode',
        },
        { status: 400 }
      );
    }

    const key = idempotencyKey || `idem_pay_${flatId}_${paymentDate}_${Date.now()}`;

    const result = await postPayment({
      flatId,
      amountPaise,
      paymentDate,
      paymentMode,
      referenceNumber,
      notes,
      allocations: allocations || [],
      idempotencyKey: key,
      actorUid: adminUser.uid,
    });

    return NextResponse.json({
      success: true,
      message: `Payment of ₹${(amountPaise / 100).toFixed(2)} recorded. Receipt: ${result.receipt.receiptNumber}`,
      ...result,
    });
  } catch (err: any) {
    console.error('Error posting payment:', err);
    const status = err.status || 500;
    return NextResponse.json({ success: false, error: err.message || 'Server error' }, { status });
  }
}
