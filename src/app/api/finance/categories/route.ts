import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser, requireAdminUser } from '@/lib/auth/server';
import { getCategories, createCategory } from '@/lib/finance/categories';

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const type = (searchParams.get('type')?.toUpperCase() as 'INCOME' | 'EXPENSE') || 'EXPENSE';

    const categories = await getCategories(type);
    return NextResponse.json({ success: true, categories });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message || 'Server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const adminUser = await requireAdminUser(request);
    const body = await request.json();
    const { name, type } = body;

    if (!name?.trim() || !['INCOME', 'EXPENSE'].includes(type)) {
      return NextResponse.json(
        { success: false, error: 'name and type (INCOME or EXPENSE) are required.' },
        { status: 400 }
      );
    }

    const category = await createCategory({
      name: name.trim(),
      type,
      actorUid: adminUser.uid,
    });

    return NextResponse.json({
      success: true,
      message: `Category "${name}" created.`,
      category,
    });
  } catch (err: any) {
    const status = err.status || 500;
    return NextResponse.json({ success: false, error: err.message || 'Server error' }, { status });
  }
}
