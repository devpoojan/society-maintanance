import { NextRequest, NextResponse } from 'next/server';
import { requireAdminUser, getAuthenticatedUser } from '@/lib/auth/server';
import { createSpecialCharge, getSpecialCharges } from '@/lib/billing/charges';

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const statusParam = (searchParams.get('status') as 'ACTIVE' | 'CANCELLED') || undefined;

    const charges = await getSpecialCharges(statusParam);
    return NextResponse.json({ success: true, charges });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message || 'Server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const adminUser = await requireAdminUser(request);
    const body = await request.json();
    const { title, description, amountPaise, dueDate, targetScope, targetIds } = body;

    const result = await createSpecialCharge({
      title,
      description,
      amountPaise,
      dueDate,
      targetScope,
      targetIds,
      actorUid: adminUser.uid,
    });

    return NextResponse.json({
      success: true,
      message: `Special charge "${title}" created for ${result.assessmentsCount} flats.`,
      ...result,
    });
  } catch (err: any) {
    const status = err.status || 500;
    return NextResponse.json({ success: false, error: err.message || 'Server error' }, { status });
  }
}
