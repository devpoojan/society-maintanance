import { NextRequest, NextResponse } from 'next/server';
import { requireAdminUser } from '@/lib/auth/server';
import { adminDb } from '@/lib/firebase/admin';
import { FinancialSummary } from '@/types/finance';
import { SocietyConfig } from '@/types/society';
import { MaintenanceBill } from '@/types/billing';
import { PaymentRecord } from '@/types/payment';
import { ExpenseRecord } from '@/types/incomeExpense';
import { getKolkataDate } from '@/lib/billing/dates';
import { addPaise } from '@/lib/formatting/currency';

export async function GET(request: NextRequest) {
  try {
    await requireAdminUser(request);
    const kolkata = getKolkataDate();
    const currentPeriod = kolkata.period; // YYYY-MM
    const currentMonthStart = `${currentPeriod}-01`;

    // 1. Fetch Society Config & Main Financial Summary
    const [configDoc, summaryDoc] = await Promise.all([
      adminDb.collection('society_settings').doc('config').get(),
      adminDb.collection('financial_summaries').doc('main').get(),
    ]);

    const config = configDoc.exists ? (configDoc.data() as SocietyConfig) : null;
    const summary: FinancialSummary = summaryDoc.exists
      ? (summaryDoc.data() as FinancialSummary)
      : {
          availableBalancePaise: 0,
          openingBalancePaise: 0,
          totalCollectedPaise: 0,
          totalExpensesPaise: 0,
          outstandingDuesPaise: 0,
          advanceBalancePaise: 0,
          updatedAt: new Date().toISOString(),
        };

    // 2. Fetch Flats Count
    const flatsSnap = await adminDb.collection('flats').where('status', '==', 'ACTIVE').get();
    const totalFlats = flatsSnap.size;

    // 3. Current Month Billed
    const currentMonthBillsSnap = await adminDb
      .collection('maintenance_bills')
      .where('billingPeriod', '==', currentPeriod)
      .get();

    let billedThisMonthPaise = 0;
    currentMonthBillsSnap.forEach((doc) => {
      const b = doc.data() as MaintenanceBill;
      billedThisMonthPaise = addPaise(billedThisMonthPaise, b.totalAmountPaise);
    });

    // 4. Overdue Flats & Outstanding Dues
    const unpaidBillsSnap = await adminDb
      .collection('maintenance_bills')
      .where('status', 'in', ['UNPAID', 'PARTIAL', 'OVERDUE'])
      .get();

    let totalOutstandingPaise = 0;
    const overdueFlatIds = new Set<string>();

    unpaidBillsSnap.forEach((doc) => {
      const b = doc.data() as MaintenanceBill;
      totalOutstandingPaise = addPaise(totalOutstandingPaise, b.outstandingAmountPaise);
      if (b.status === 'OVERDUE' || b.dueDate < kolkata.isoDate) {
        overdueFlatIds.add(b.flatId);
      }
    });

    // 5. Total Advances from active advance credits
    const activeAdvancesSnap = await adminDb
      .collection('advance_credits')
      .where('status', '==', 'ACTIVE')
      .get();

    let totalAdvanceBalancePaise = 0;
    activeAdvancesSnap.forEach((doc) => {
      totalAdvanceBalancePaise = addPaise(
        totalAdvanceBalancePaise,
        doc.data().remainingAmountPaise || 0
      );
    });

    // 6. Current Month Collections
    const monthPaymentsSnap = await adminDb
      .collection('payments')
      .where('paymentDate', '>=', currentMonthStart)
      .where('status', '==', 'POSTED')
      .get();

    let collectedThisMonthPaise = 0;
    monthPaymentsSnap.forEach((doc) => {
      const p = doc.data() as PaymentRecord;
      collectedThisMonthPaise = addPaise(collectedThisMonthPaise, p.amountPaise);
    });

    // 7. Current Month Expenses
    const monthExpensesSnap = await adminDb
      .collection('expenses')
      .where('expenseDate', '>=', currentMonthStart)
      .where('status', '==', 'POSTED')
      .get();

    let expensesThisMonthPaise = 0;
    const categoryExpenseMap = new Map<string, number>();

    monthExpensesSnap.forEach((doc) => {
      const exp = doc.data() as ExpenseRecord;
      expensesThisMonthPaise = addPaise(expensesThisMonthPaise, exp.amountPaise);
      const cat = exp.categoryName || 'Other Expense';
      categoryExpenseMap.set(cat, addPaise(categoryExpenseMap.get(cat) || 0, exp.amountPaise));
    });

    // 8. Recent 5 Payments
    const recentPaymentsSnap = await adminDb
      .collection('payments')
      .orderBy('createdAt', 'desc')
      .limit(5)
      .get();

    const recentPayments = recentPaymentsSnap.docs.map((d) => d.data() as PaymentRecord);

    // 9. Monthly Cash Flow Trend (Last 6 Months)
    const trendMonths: Array<{ month: string; period: string }> = [];
    const dateCursor = new Date(Date.UTC(kolkata.year, kolkata.month - 1, 1));
    for (let i = 5; i >= 0; i--) {
      const d = new Date(dateCursor);
      d.setUTCMonth(d.getUTCMonth() - i);
      const y = d.getUTCFullYear();
      const m = (d.getUTCMonth() + 1).toString().padStart(2, '0');
      const periodStr = `${y}-${m}`;
      const monthName = d.toLocaleString('en-US', { month: 'short' });
      trendMonths.push({ month: `${monthName} ${y}`, period: periodStr });
    }

    const trendData = await Promise.all(
      trendMonths.map(async ({ month, period }) => {
        const pStart = `${period}-01`;
        const pEnd = `${period}-31`;

        const [pSnap, eSnap] = await Promise.all([
          adminDb
            .collection('payments')
            .where('paymentDate', '>=', pStart)
            .where('paymentDate', '<=', pEnd)
            .where('status', '==', 'POSTED')
            .get(),
          adminDb
            .collection('expenses')
            .where('expenseDate', '>=', pStart)
            .where('expenseDate', '<=', pEnd)
            .where('status', '==', 'POSTED')
            .get(),
        ]);

        let col = 0;
        pSnap.forEach((doc) => {
          col += doc.data().amountPaise || 0;
        });

        let exp = 0;
        eSnap.forEach((doc) => {
          exp += doc.data().amountPaise || 0;
        });

        return {
          month,
          period,
          collectedRupees: col / 100,
          expensesRupees: exp / 100,
        };
      })
    );

    // Expense Categories Chart Data
    const expenseCategoriesData = Array.from(categoryExpenseMap.entries()).map(([name, paise]) => ({
      name,
      amountRupees: paise / 100,
    }));

    return NextResponse.json({
      success: true,
      data: {
        societyName: config?.societyName || 'Residential Society',
        currentPeriod,
        metrics: {
          availableBalancePaise: summary.availableBalancePaise,
          totalFlats,
          overdueFlatsCount: overdueFlatIds.size,
          billedThisMonthPaise,
          collectedThisMonthPaise,
          expensesThisMonthPaise,
          totalOutstandingPaise,
          advanceBalancePaise: totalAdvanceBalancePaise,
        },
        trendData,
        expenseCategoriesData,
        recentPayments,
      },
    });
  } catch (err: any) {
    console.error('Error in Admin Dashboard API:', err);
    const status = err.status || 500;
    return NextResponse.json({ success: false, error: err.message || 'Server error' }, { status });
  }
}
