import { NextRequest, NextResponse } from 'next/server';
import { requireAdminUser } from '@/lib/auth/server';
import { generateFinancialReport } from '@/lib/reports/service';
import { getFinancialYear } from '@/lib/reports/financialYear';
import { ReportType, ReportFilter } from '@/types/reports';

export async function GET(request: NextRequest) {
  try {
    await requireAdminUser(request);

    const { searchParams } = new URL(request.url);
    const reportType = (searchParams.get('reportType') || 'monthly_maintenance_collection') as ReportType;
    const fy = searchParams.get('fy') || getFinancialYear();
    const block = searchParams.get('block') || undefined;
    const flatId = searchParams.get('flatId') || undefined;
    const categoryId = searchParams.get('categoryId') || undefined;
    const paymentMode = searchParams.get('paymentMode') as any || undefined;

    const filter: ReportFilter = {
      financialYear: fy,
      block,
      flatId,
      categoryId,
      paymentMode,
    };

    const report = await generateFinancialReport(reportType, filter);

    return NextResponse.json({
      success: true,
      report,
    });
  } catch (error: any) {
    console.error('Error generating financial report:', error);
    const status = error.message?.includes('Unauthorized') || error.message?.includes('Admin access') ? 401 : 500;
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to generate financial report' },
      { status }
    );
  }
}
