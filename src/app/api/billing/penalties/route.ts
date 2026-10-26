import { NextRequest, NextResponse } from 'next/server';
import { requireAdminUser, getAuthenticatedUser } from '@/lib/auth/server';
import { assessLatePenalties, getPenaltyAssessments } from '@/lib/billing/penalties';

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const billId = searchParams.get('billId') || undefined;
    const flatId = searchParams.get('flatId') || undefined;
    const assessmentPeriod = searchParams.get('assessmentPeriod') || undefined;

    const assessments = await getPenaltyAssessments({ billId, flatId, assessmentPeriod });
    return NextResponse.json({ success: true, assessments });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message || 'Server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const adminUser = await requireAdminUser(request);
    const body = await request.json();
    const { billingPeriod, forceCurrentDate } = body;

    if (!billingPeriod || !/^\d{4}-(0[1-9]|1[0-2])$/.test(billingPeriod.trim())) {
      return NextResponse.json(
        { success: false, error: 'Invalid or missing billingPeriod. Expected format: YYYY-MM.' },
        { status: 400 }
      );
    }

    const result = await assessLatePenalties({
      billingPeriod: billingPeriod.trim(),
      actorUid: adminUser.uid,
      forceCurrentDate,
    });

    return NextResponse.json({
      success: true,
      message: `Penalty assessment completed. Assessed: ${result.assessedCount}, Skipped: ${result.skippedCount}`,
      ...result,
    });
  } catch (err: any) {
    const status = err.status || 500;
    return NextResponse.json({ success: false, error: err.message || 'Server error' }, { status });
  }
}
