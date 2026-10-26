import { NextRequest, NextResponse } from 'next/server';
import { requireAdminUser } from '@/lib/auth/server';
import { cancelSpecialCharge } from '@/lib/billing/charges';

export async function POST(request: NextRequest) {
  try {
    const adminUser = await requireAdminUser(request);
    const body = await request.json();
    const { chargeId, reason } = body;

    if (!chargeId) {
      return NextResponse.json(
        { success: false, error: 'chargeId is required.' },
        { status: 400 }
      );
    }

    await cancelSpecialCharge({
      chargeId,
      actorUid: adminUser.uid,
      reason,
    });

    return NextResponse.json({
      success: true,
      message: 'Special charge and its unpaid assessments have been cancelled.',
    });
  } catch (err: any) {
    const status = err.status || 500;
    return NextResponse.json({ success: false, error: err.message || 'Server error' }, { status });
  }
}
