import { NextRequest, NextResponse } from 'next/server';
import { requireAdminUser, getAuthenticatedUser } from '@/lib/auth/server';
import { updateCategoryRate, getCategoryRateHistory } from '@/lib/billing/rates';

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const categoryId = searchParams.get('categoryId');
    if (!categoryId) {
      return NextResponse.json(
        { success: false, error: 'Missing required query parameter: categoryId' },
        { status: 400 }
      );
    }

    const rates = await getCategoryRateHistory(categoryId);
    return NextResponse.json({ success: true, rates });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message || 'Server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const adminUser = await requireAdminUser(request);
    const body = await request.json();
    const { categoryId, newAmountPaise, effectiveFrom, reason } = body;

    if (!categoryId || typeof newAmountPaise !== 'number' || !effectiveFrom) {
      return NextResponse.json(
        {
          success: false,
          error: 'Missing required fields: categoryId, newAmountPaise (integer paise), effectiveFrom (YYYY-MM-DD)',
        },
        { status: 400 }
      );
    }

    const newRate = await updateCategoryRate({
      categoryId,
      newAmountPaise,
      effectiveFrom,
      actorUid: adminUser.uid,
      reason,
    });

    return NextResponse.json({
      success: true,
      message: 'Maintenance category rate successfully updated.',
      rate: newRate,
    });
  } catch (err: any) {
    const status = err.status || 500;
    return NextResponse.json({ success: false, error: err.message || 'Server error' }, { status });
  }
}
