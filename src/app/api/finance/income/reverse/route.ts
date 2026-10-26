import { NextRequest, NextResponse } from 'next/server';
import { requireAdminUser } from '@/lib/auth/server';
import { reverseIncome } from '@/lib/finance/income';

export async function POST(request: NextRequest) {
  try {
    const adminUser = await requireAdminUser(request);
    const body = await request.json();
    const { incomeId, reversalReason } = body;

    if (!incomeId || !reversalReason?.trim()) {
      return NextResponse.json(
        { success: false, error: 'incomeId and reversalReason are required.' },
        { status: 400 }
      );
    }

    const reversedIncome = await reverseIncome({
      incomeId,
      reversalReason: reversalReason.trim(),
      actorUid: adminUser.uid,
    });

    return NextResponse.json({
      success: true,
      message: `Income "${incomeId}" successfully reversed.`,
      income: reversedIncome,
    });
  } catch (err: any) {
    console.error('Error reversing income:', err);
    const status = err.status || 500;
    return NextResponse.json({ success: false, error: err.message || 'Server error' }, { status });
  }
}
