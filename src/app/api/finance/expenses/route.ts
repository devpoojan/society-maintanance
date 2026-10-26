import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser, requireAdminUser } from '@/lib/auth/server';
import { postExpense, getExpenseList } from '@/lib/finance/expenses';
import { EntryStatus } from '@/types/incomeExpense';

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const categoryId = searchParams.get('categoryId') || undefined;
    const status = (searchParams.get('status') as EntryStatus) || undefined;
    const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!, 10) : undefined;

    const expenses = await getExpenseList({ categoryId, status, limit });
    return NextResponse.json({ success: true, expenses });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message || 'Server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const adminUser = await requireAdminUser(request);
    const body = await request.json();

    const {
      title,
      categoryId,
      amountPaise,
      expenseDate,
      vendorName,
      paymentMode,
      referenceNumber,
      description,
      attachmentPath,
    } = body;

    if (!title || !categoryId || typeof amountPaise !== 'number' || amountPaise <= 0 || !expenseDate || !paymentMode) {
      return NextResponse.json(
        {
          success: false,
          error: 'Missing or invalid fields: title, categoryId, amountPaise (positive integer), expenseDate, paymentMode',
        },
        { status: 400 }
      );
    }

    const expense = await postExpense({
      title,
      categoryId,
      amountPaise,
      expenseDate,
      vendorName,
      paymentMode,
      referenceNumber,
      description,
      attachmentPath,
      actorUid: adminUser.uid,
    });

    return NextResponse.json({
      success: true,
      message: `Expense entry "${title}" successfully recorded.`,
      expense,
    });
  } catch (err: any) {
    console.error('Error posting expense:', err);
    const status = err.status || 500;
    return NextResponse.json({ success: false, error: err.message || 'Server error' }, { status });
  }
}
