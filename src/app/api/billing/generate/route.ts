import { NextRequest, NextResponse } from 'next/server';
import { requireAdminUser } from '@/lib/auth/server';
import { generateMonthlyBills } from '@/lib/billing/generator';

export async function POST(request: NextRequest) {
  try {
    const adminUser = await requireAdminUser(request);
    const body = await request.json();

    const { billingPeriod } = body;
    if (!billingPeriod || !/^\d{4}-(0[1-9]|1[0-2])$/.test(billingPeriod.trim())) {
      return NextResponse.json(
        { success: false, error: 'Invalid or missing billingPeriod. Expected format: YYYY-MM.' },
        { status: 400 }
      );
    }

    const job = await generateMonthlyBills({
      billingPeriod: billingPeriod.trim(),
      triggeredBy: adminUser.uid,
    });

    return NextResponse.json({
      success: true,
      message: `Billing job completed. Generated: ${job.generatedCount}, Skipped: ${job.skippedCount}, Errors: ${job.errorCount}`,
      job,
    });
  } catch (err: any) {
    console.error('Error generating bills:', err);
    const status = err.status || 500;
    return NextResponse.json({ success: false, error: err.message || 'Server error' }, { status });
  }
}
