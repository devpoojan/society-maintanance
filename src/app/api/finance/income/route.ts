import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser, requireAdminUser } from '@/lib/auth/server';
import { postIncome, getIncomeList } from '@/lib/finance/income';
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

    const incomeList = await getIncomeList({ categoryId, status, limit });
    return NextResponse.json({ success: true, income: incomeList });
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
      incomeDate,
      paymentMode,
      referenceNumber,
      description,
      attachmentPath,
    } = body;

    if (!title || !categoryId || typeof amountPaise !== 'number' || amountPaise <= 0 || !incomeDate || !paymentMode) {
      return NextResponse.json(
        {
          success: false,
          error: 'Missing or invalid fields: title, categoryId, amountPaise (positive integer), incomeDate, paymentMode',
        },
        { status: 400 }
      );
    }

    const income = await postIncome({
      title,
      categoryId,
      amountPaise,
      incomeDate,
      paymentMode,
      referenceNumber,
      description,
      attachmentPath,
      actorUid: adminUser.uid,
    });

    return NextResponse.json({
      success: true,
      message: `Income entry "${title}" successfully recorded.`,
      income,
    });
  } catch (err: any) {
    console.error('Error posting income:', err);
    const status = err.status || 500;
    return NextResponse.json({ success: false, error: err.message || 'Server error' }, { status });
  }
}
