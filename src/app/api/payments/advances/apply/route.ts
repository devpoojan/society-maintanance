import { NextRequest, NextResponse } from 'next/server';
import { requireAdminUser } from '@/lib/auth/server';
import { applyAdvanceCredit } from '@/lib/payments/service';

export async function POST(request: NextRequest) {
  try {
    const adminUser = await requireAdminUser(request);
    const body = await request.json();
    const { creditId, allocations } = body;

    if (!creditId || !Array.isArray(allocations) || allocations.length === 0) {
      return NextResponse.json(
        { success: false, error: 'creditId and non-empty allocations array are required.' },
        { status: 400 }
      );
    }

    const updatedCredit = await applyAdvanceCredit({
      creditId,
      allocations,
      actorUid: adminUser.uid,
    });

    return NextResponse.json({
      success: true,
      message: 'Advance credit successfully applied to selected targets.',
      credit: updatedCredit,
    });
  } catch (err: any) {
    const status = err.status || 500;
    return NextResponse.json({ success: false, error: err.message || 'Server error' }, { status });
  }
}
