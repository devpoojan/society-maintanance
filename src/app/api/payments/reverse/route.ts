import { NextRequest, NextResponse } from 'next/server';
import { requireAdminUser } from '@/lib/auth/server';
import { reversePayment } from '@/lib/payments/service';

export async function POST(request: NextRequest) {
  try {
    const adminUser = await requireAdminUser(request);
    const body = await request.json();
    const { paymentId, reversalReason } = body;

    if (!paymentId || !reversalReason?.trim()) {
      return NextResponse.json(
        { success: false, error: 'paymentId and reversalReason are required.' },
        { status: 400 }
      );
    }

    const reversedPayment = await reversePayment({
      paymentId,
      reversalReason: reversalReason.trim(),
      actorUid: adminUser.uid,
    });

    return NextResponse.json({
      success: true,
      message: `Payment "${paymentId}" has been successfully reversed. Target balances and ledger have been compensated.`,
      payment: reversedPayment,
    });
  } catch (err: any) {
    console.error('Error reversing payment:', err);
    const status = err.status || 500;
    return NextResponse.json({ success: false, error: err.message || 'Server error' }, { status });
  }
}
