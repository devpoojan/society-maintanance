import { NextRequest, NextResponse } from 'next/server';
import { requireAdminUser } from '@/lib/auth/server';
import { generateFinancialReport } from '@/lib/reports/service';
import { generateReportExcelBuffer } from '@/lib/reports/excel';
import { getFinancialYear } from '@/lib/reports/financialYear';
import { adminDb } from '@/lib/firebase/admin';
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

    const [report, configDoc] = await Promise.all([
      generateFinancialReport(reportType, filter),
      adminDb.collection('society_settings').doc('config').get(),
    ]);

    const societyName = configDoc.exists ? (configDoc.data()?.name || 'Housing Society') : 'Housing Society';
    const excelBuffer = generateReportExcelBuffer(societyName, report);

    const filename = `${reportType}_${fy.replace('-', '_')}.xlsx`;

    return new NextResponse(excelBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'no-store, max-age=0',
      },
    });
  } catch (error: any) {
    console.error('Error generating Excel export:', error);
    const status = error.message?.includes('Unauthorized') || error.message?.includes('Admin access') ? 401 : 500;
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to export report to Excel' },
      { status }
    );
  }
}
