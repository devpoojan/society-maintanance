import { NextRequest, NextResponse } from 'next/server';
import { requireAdminUser } from '@/lib/auth/server';
import { reverseExpense } from '@/lib/finance/expenses';

export async function POST(request: NextRequest) {
  try {
    const adminUser = await requireAdminUser(request);
    const body = await request.json();
    const { expenseId, reversalReason } = body;

    if (!expenseId || !reversalReason?.trim()) {
      return NextResponse.json(
        { success: false, error: 'expenseId and reversalReason are required.' },
        { status: 400 }
      );
    }

    const reversedExpense = await reverseExpense({
      expenseId,
      reversalReason: reversalReason.trim(),
      actorUid: adminUser.uid,
    });

    return NextResponse.json({
      success: true,
      message: `Expense "${expenseId}" successfully reversed.`,
      expense: reversedExpense,
    });
  } catch (err: any) {
    console.error('Error reversing expense:', err);
    const status = err.status || 500;
    return NextResponse.json({ success: false, error: err.message || 'Server error' }, { status });
  }
}
