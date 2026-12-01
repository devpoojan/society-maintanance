/**
 * Financial Reports Service.
 *
 * Implements 14 financial and accounting reports per PRD section 22.1.
 * Authoritative, integer paise arithmetic, modified cash basis and accruals distinction.
 */

import { adminDb } from '@/lib/firebase/admin';
import {
  ReportType,
  ReportFilter,
  ReportResult,
  ReportColumn,
} from '@/types/reports';
import { Paise } from '@/types/finance';
import { parseFinancialYear, isDateInFinancialYear, isPeriodInFinancialYear } from './financialYear';
import { formatPaiseToRupees } from '@/lib/formatting/currency';

// --- PURE AGGREGATION & REPORT BUILDING FUNCTIONS (Exposed for Testing) ---

export function buildMonthlyMaintenanceReport(
  months: string[],
  bills: any[]
): {
  rows: any[];
  summaryMetrics: any[];
  chartData: any[];
} {
  const monthMap = new Map<
    string,
    { billed: Paise; collected: Paise; balance: Paise; count: number }
  >();

  for (const m of months) {
    monthMap.set(m, { billed: 0, collected: 0, balance: 0, count: 0 });
  }

  for (const bill of bills) {
    if (bill.status === 'CANCELLED') continue;
    const period = bill.billingPeriod;
    if (monthMap.has(period)) {
      const entry = monthMap.get(period)!;
      entry.billed += bill.totalAmountPaise || 0;
      entry.collected += bill.paidAmountPaise || 0;
      entry.balance += bill.balanceAmountPaise || 0;
      entry.count += 1;
    }
  }

  let totalBilled: Paise = 0;
  let totalCollected: Paise = 0;
  let totalBalance: Paise = 0;

  const rows = months.map((month) => {
    const data = monthMap.get(month)!;
    totalBilled += data.billed;
    totalCollected += data.collected;
    totalBalance += data.balance;

    const collectionPercent = data.billed > 0
      ? Math.round((data.collected / data.billed) * 100 * 10) / 10
      : 0;

    return {
      period: month,
      billCount: data.count,
      billedPaise: data.billed,
      collectedPaise: data.collected,
      balancePaise: data.balance,
      collectionPercent: `${collectionPercent}%`,
    };
  });

  const overallPercent = totalBilled > 0
    ? Math.round((totalCollected / totalBilled) * 100 * 10) / 10
    : 0;

  const summaryMetrics = [
    { label: 'Total Billed', labelKey: 'reports.metrics.totalBilled', value: formatPaiseToRupees(totalBilled), isCurrency: true, paiseValue: totalBilled },
    { label: 'Total Collected', labelKey: 'reports.metrics.totalCollected', value: formatPaiseToRupees(totalCollected), isCurrency: true, paiseValue: totalCollected },
    { label: 'Total Outstanding', labelKey: 'reports.metrics.totalOutstanding', value: formatPaiseToRupees(totalBalance), isCurrency: true, paiseValue: totalBalance },
    { label: 'Collection Rate', labelKey: 'reports.metrics.collectionRate', value: `${overallPercent}%` },
  ];

  const chartData = rows.map((r) => ({
    name: r.period,
    billed: r.billedPaise / 100,
    collected: r.collectedPaise / 100,
  }));

  return { rows, summaryMetrics, chartData };
}

export function buildFlatWiseOutstandingReport(
  flats: any[],
  bills: any[],
  advances: any[]
): {
  rows: any[];
  summaryMetrics: any[];
} {
  // Map bills by flatId
  const billMap = new Map<string, {
    openingDues: Paise;
    maintenanceBilled: Paise;
    specialCharges: Paise;
    penalties: Paise;
    totalPaid: Paise;
    outstanding: Paise;
  }>();

  for (const flat of flats) {
    billMap.set(flat.id, {
      openingDues: flat.openingDuesPaise || 0,
      maintenanceBilled: 0,
      specialCharges: 0,
      penalties: 0,
      totalPaid: 0,
      outstanding: 0,
    });
  }

  for (const bill of bills) {
    if (bill.status === 'CANCELLED') continue;
    const flatData = billMap.get(bill.flatId);
    if (!flatData) continue;

    if (bill.billType === 'OPENING_DUES') {
      // Opening dues balance
      flatData.totalPaid += bill.paidAmountPaise || 0;
      flatData.outstanding += bill.balanceAmountPaise || 0;
    } else if (bill.billType === 'SPECIAL_CHARGE') {
      flatData.specialCharges += bill.baseAmountPaise || 0;
      flatData.totalPaid += bill.paidAmountPaise || 0;
      flatData.outstanding += bill.balanceAmountPaise || 0;
    } else {
      // Monthly bill
      flatData.maintenanceBilled += bill.baseAmountPaise || 0;
      flatData.penalties += bill.latePenaltyPaise || 0;
      flatData.totalPaid += bill.paidAmountPaise || 0;
      flatData.outstanding += bill.balanceAmountPaise || 0;
    }
  }

  // Map advance balances by flatId
  const advanceMap = new Map<string, Paise>();
  for (const adv of advances) {
    const cur = advanceMap.get(adv.flatId) || 0;
    advanceMap.set(adv.flatId, cur + (adv.balancePaise || 0));
  }

  let totalOutstanding: Paise = 0;
  let totalAdvanceHeld: Paise = 0;
  let flatsWithDuesCount = 0;

  const rows = flats.map((flat) => {
    const b = billMap.get(flat.id)!;
    const advBal = advanceMap.get(flat.id) || 0;
    const totalBilled = b.openingDues + b.maintenanceBilled + b.specialCharges + b.penalties;

    totalOutstanding += b.outstanding;
    totalAdvanceHeld += advBal;
    if (b.outstanding > 0) flatsWithDuesCount++;

    return {
      flatId: flat.id,
      flatNumber: flat.flatNumber,
      block: flat.block || '-',
      ownerName: flat.ownerName || '-',
      categoryName: flat.categoryName || '-',
      openingDuesPaise: b.openingDues,
      maintenanceBilledPaise: b.maintenanceBilled,
      specialChargesPaise: b.specialCharges,
      penaltiesPaise: b.penalties,
      totalBilledPaise: totalBilled,
      totalPaidPaise: b.totalPaid,
      outstandingPaise: b.outstanding,
      advanceBalancePaise: advBal,
    };
  }).sort((a, b) => b.outstandingPaise - a.outstandingPaise);

  const summaryMetrics = [
    { label: 'Total Outstanding Dues', labelKey: 'reports.metrics.totalOutstanding', value: formatPaiseToRupees(totalOutstanding), isCurrency: true, paiseValue: totalOutstanding },
    { label: 'Flats with Dues', labelKey: 'reports.metrics.flatsWithDues', value: `${flatsWithDuesCount} / ${flats.length}` },
    { label: 'Total Advance Held', labelKey: 'reports.metrics.totalAdvanceHeld', value: formatPaiseToRupees(totalAdvanceHeld), isCurrency: true, paiseValue: totalAdvanceHeld },
  ];

  return { rows, summaryMetrics };
}

export function buildIncomeSummaryReport(
  incomes: any[],
  payments: any[]
): {
  rows: any[];
  summaryMetrics: any[];
  chartData: any[];
} {
  const catMap = new Map<string, { count: number; totalPaise: Paise }>();

  // 1. Maintenance & Advance cash collections
  let totalMaintCash: Paise = 0;
  let maintTxCount = 0;
  for (const pay of payments) {
    if (pay.status === 'REVERSED') continue;
    totalMaintCash += pay.totalAmountPaise || 0;
    maintTxCount++;
  }
  if (totalMaintCash > 0 || maintTxCount > 0) {
    catMap.set('Maintenance & Collections', { count: maintTxCount, totalPaise: totalMaintCash });
  }

  // 2. Other Society Incomes
  for (const inc of incomes) {
    if (inc.status === 'REVERSED') continue;
    const cat = inc.categoryName || 'Other Income';
    const cur = catMap.get(cat) || { count: 0, totalPaise: 0 };
    cur.count += 1;
    cur.totalPaise += inc.amountPaise || 0;
    catMap.set(cat, cur);
  }

  let totalIncome: Paise = 0;
  let totalCount = 0;
  catMap.forEach((val) => {
    totalIncome += val.totalPaise;
    totalCount += val.count;
  });

  const rows: any[] = [];
  catMap.forEach((val, categoryName) => {
    const percent = totalIncome > 0
      ? Math.round((val.totalPaise / totalIncome) * 100 * 10) / 10
      : 0;
    rows.push({
      categoryName,
      transactionCount: val.count,
      totalPaise: val.totalPaise,
      percentage: `${percent}%`,
    });
  });

  rows.sort((a, b) => b.totalPaise - a.totalPaise);

  const summaryMetrics = [
    { label: 'Total Income', labelKey: 'reports.metrics.totalIncome', value: formatPaiseToRupees(totalIncome), isCurrency: true, paiseValue: totalIncome },
    { label: 'Total Transactions', labelKey: 'reports.metrics.totalTransactions', value: totalCount },
  ];

  const chartData = rows.map((r) => ({
    name: r.categoryName,
    value: r.totalPaise / 100,
  }));

  return { rows, summaryMetrics, chartData };
}

export function buildExpenseSummaryReport(expenses: any[]): {
  rows: any[];
  summaryMetrics: any[];
  chartData: any[];
} {
  const catMap = new Map<string, { count: number; totalPaise: Paise }>();

  for (const exp of expenses) {
    if (exp.status === 'REVERSED') continue;
    const cat = exp.categoryName || 'General Expense';
    const cur = catMap.get(cat) || { count: 0, totalPaise: 0 };
    cur.count += 1;
    cur.totalPaise += exp.amountPaise || 0;
    catMap.set(cat, cur);
  }

  let totalExpense: Paise = 0;
  let totalCount = 0;
  catMap.forEach((val) => {
    totalExpense += val.totalPaise;
    totalCount += val.count;
  });

  const rows: any[] = [];
  catMap.forEach((val, categoryName) => {
    const percent = totalExpense > 0
      ? Math.round((val.totalPaise / totalExpense) * 100 * 10) / 10
      : 0;
    rows.push({
      categoryName,
      transactionCount: val.count,
      totalPaise: val.totalPaise,
      percentage: `${percent}%`,
    });
  });

  rows.sort((a, b) => b.totalPaise - a.totalPaise);

  const summaryMetrics = [
    { label: 'Total Expenses', labelKey: 'reports.metrics.totalExpenses', value: formatPaiseToRupees(totalExpense), isCurrency: true, paiseValue: totalExpense },
    { label: 'Expense Entries', labelKey: 'reports.metrics.expenseCount', value: totalCount },
  ];

  const chartData = rows.map((r) => ({
    name: r.categoryName,
    value: r.totalPaise / 100,
  }));

  return { rows, summaryMetrics, chartData };
}

export function buildIncomeVsExpenseReport(
  months: string[],
  payments: any[],
  incomes: any[],
  expenses: any[]
): {
  rows: any[];
  summaryMetrics: any[];
  chartData: any[];
} {
  const monthMap = new Map<string, { income: Paise; expense: Paise }>();
  for (const m of months) {
    monthMap.set(m, { income: 0, expense: 0 });
  }

  // 1. Incomes from payments (by paymentDate YYYY-MM)
  for (const p of payments) {
    if (p.status === 'REVERSED') continue;
    const m = (p.paymentDate || '').slice(0, 7);
    if (monthMap.has(m)) {
      monthMap.get(m)!.income += p.totalAmountPaise || 0;
    }
  }

  // 2. Incomes from other income records
  for (const inc of incomes) {
    if (inc.status === 'REVERSED') continue;
    const m = (inc.date || '').slice(0, 7);
    if (monthMap.has(m)) {
      monthMap.get(m)!.income += inc.amountPaise || 0;
    }
  }

  // 3. Expenses
  for (const exp of expenses) {
    if (exp.status === 'REVERSED') continue;
    const m = (exp.expenseDate || '').slice(0, 7);
    if (monthMap.has(m)) {
      monthMap.get(m)!.expense += exp.amountPaise || 0;
    }
  }

  let totalIncome: Paise = 0;
  let totalExpense: Paise = 0;

  const rows = months.map((m) => {
    const data = monthMap.get(m)!;
    totalIncome += data.income;
    totalExpense += data.expense;
    const net = data.income - data.expense;

    return {
      period: m,
      incomePaise: data.income,
      expensePaise: data.expense,
      netPaise: net,
      status: net >= 0 ? 'Surplus' : 'Deficit',
    };
  });

  const totalNet = totalIncome - totalExpense;

  const summaryMetrics = [
    { label: 'Total Inflow (Cash)', labelKey: 'reports.metrics.totalInflows', value: formatPaiseToRupees(totalIncome), isCurrency: true, paiseValue: totalIncome },
    { label: 'Total Outflow (Cash)', labelKey: 'reports.metrics.totalOutflows', value: formatPaiseToRupees(totalExpense), isCurrency: true, paiseValue: totalExpense },
    { label: 'Net Surplus / Deficit', labelKey: 'reports.metrics.netSurplusDeficit', value: formatPaiseToRupees(totalNet), isCurrency: true, paiseValue: totalNet },
  ];

  const chartData = rows.map((r) => ({
    name: r.period,
    income: r.incomePaise / 100,
    expense: r.expensePaise / 100,
    net: r.netPaise / 100,
  }));

  return { rows, summaryMetrics, chartData };
}

// --- MASTER REPORT SERVICE ENGINE ---

export async function generateFinancialReport(
  reportType: ReportType,
  filter: ReportFilter
): Promise<ReportResult> {
  const fyInfo = parseFinancialYear(filter.financialYear);
  const now = new Date().toISOString();

  switch (reportType) {
    case 'monthly_maintenance_collection': {
      // Query bills for the FY months
      const billsSnap = await adminDb
        .collection('bills')
        .where('billingPeriod', '>=', fyInfo.months[0])
        .where('billingPeriod', '<=', fyInfo.months[11])
        .get();

      let bills = billsSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
      if (filter.block) {
        bills = bills.filter((b: any) => b.flatId?.startsWith(filter.block!));
      }

      const { rows, summaryMetrics, chartData } = buildMonthlyMaintenanceReport(fyInfo.months, bills);

      const columns: ReportColumn[] = [
        { key: 'period', header: 'Billing Period', headerKey: 'reports.columns.period', type: 'text' },
        { key: 'billCount', header: 'Bills', headerKey: 'reports.columns.billCount', type: 'number', align: 'center' },
        { key: 'billedPaise', header: 'Billed Amount', headerKey: 'reports.columns.billedAmount', type: 'currency', align: 'right' },
        { key: 'collectedPaise', header: 'Collected Amount', headerKey: 'reports.columns.collectedAmount', type: 'currency', align: 'right' },
        { key: 'balancePaise', header: 'Outstanding', headerKey: 'reports.columns.outstanding', type: 'currency', align: 'right' },
        { key: 'collectionPercent', header: 'Collection %', headerKey: 'reports.columns.collectionPercent', type: 'text', align: 'center' },
      ];

      return {
        reportType,
        title: 'Monthly Maintenance Collection Report',
        titleKey: 'reports.titles.monthly_maintenance_collection',
        generatedAt: now,
        financialYear: filter.financialYear,
        filter,
        summaryMetrics,
        columns,
        rows,
        chartData,
      };
    }

    case 'flat_wise_outstanding': {
      // Query flats
      let flatsQuery: FirebaseFirestore.Query = adminDb.collection('flats').where('isActive', '==', true);
      if (filter.block) {
        flatsQuery = flatsQuery.where('block', '==', filter.block);
      }
      const flatsSnap = await flatsQuery.get();
      const flats = flatsSnap.docs.map((d) => ({ id: d.id, ...d.data() }));

      // Query all uncancelled bills
      const billsSnap = await adminDb.collection('bills').get();
      const bills = billsSnap.docs.map((d) => ({ id: d.id, ...d.data() }));

      // Query advance credits
      const advancesSnap = await adminDb.collection('advance_credits').get();
      const advances = advancesSnap.docs.map((d) => ({ id: d.id, ...d.data() }));

      const { rows, summaryMetrics } = buildFlatWiseOutstandingReport(flats, bills, advances);

      const columns: ReportColumn[] = [
        { key: 'flatNumber', header: 'Flat', headerKey: 'reports.columns.flatNumber', type: 'text' },
        { key: 'block', header: 'Wing', headerKey: 'reports.columns.block', type: 'text', align: 'center' },
        { key: 'ownerName', header: 'Owner Name', headerKey: 'reports.columns.ownerName', type: 'text' },
        { key: 'categoryName', header: 'Category', headerKey: 'reports.columns.categoryName', type: 'text' },
        { key: 'openingDuesPaise', header: 'Opening Dues', headerKey: 'reports.columns.openingDues', type: 'currency', align: 'right' },
        { key: 'maintenanceBilledPaise', header: 'Maintenance', headerKey: 'reports.columns.maintenance', type: 'currency', align: 'right' },
        { key: 'specialChargesPaise', header: 'Extra Charges', headerKey: 'reports.columns.specialCharges', type: 'currency', align: 'right' },
        { key: 'penaltiesPaise', header: 'Late Fee', headerKey: 'reports.columns.penalties', type: 'currency', align: 'right' },
        { key: 'totalBilledPaise', header: 'Total Dues', headerKey: 'reports.columns.totalBilled', type: 'currency', align: 'right' },
        { key: 'totalPaidPaise', header: 'Paid', headerKey: 'reports.columns.totalPaid', type: 'currency', align: 'right' },
        { key: 'outstandingPaise', header: 'Net Outstanding', headerKey: 'reports.columns.outstanding', type: 'currency', align: 'right' },
        { key: 'advanceBalancePaise', header: 'Advance Credit', headerKey: 'reports.columns.advanceBalance', type: 'currency', align: 'right' },
      ];

      return {
        reportType,
        title: 'Flat-wise Outstanding Dues Report',
        titleKey: 'reports.titles.flat_wise_outstanding',
        generatedAt: now,
        financialYear: filter.financialYear,
        filter,
        summaryMetrics,
        columns,
        rows,
      };
    }

    case 'income_summary': {
      // Incomes
      const incomeSnap = await adminDb
        .collection('income_records')
        .where('date', '>=', fyInfo.startDateStr)
        .where('date', '<=', fyInfo.endDateStr)
        .get();
      const incomes = incomeSnap.docs.map((d) => ({ id: d.id, ...d.data() }));

      // Payments
      const paymentsSnap = await adminDb
        .collection('payments')
        .where('paymentDate', '>=', fyInfo.startDateStr)
        .where('paymentDate', '<=', fyInfo.endDateStr)
        .get();
      const payments = paymentsSnap.docs.map((d) => ({ id: d.id, ...d.data() }));

      const { rows, summaryMetrics, chartData } = buildIncomeSummaryReport(incomes, payments);

      const columns: ReportColumn[] = [
        { key: 'categoryName', header: 'Income Category', headerKey: 'reports.columns.categoryName', type: 'text' },
        { key: 'transactionCount', header: 'Transactions', headerKey: 'reports.columns.transactionCount', type: 'number', align: 'center' },
        { key: 'totalPaise', header: 'Total Amount', headerKey: 'reports.columns.totalAmount', type: 'currency', align: 'right' },
        { key: 'percentage', header: 'Share %', headerKey: 'reports.columns.percentage', type: 'text', align: 'center' },
      ];

      return {
        reportType,
        title: 'Society Income Summary Report',
        titleKey: 'reports.titles.income_summary',
        generatedAt: now,
        financialYear: filter.financialYear,
        filter,
        summaryMetrics,
        columns,
        rows,
        chartData,
      };
    }

    case 'expense_summary': {
      const expensesSnap = await adminDb
        .collection('expense_records')
        .where('expenseDate', '>=', fyInfo.startDateStr)
        .where('expenseDate', '<=', fyInfo.endDateStr)
        .get();
      const expenses = expensesSnap.docs.map((d) => ({ id: d.id, ...d.data() }));

      const { rows, summaryMetrics, chartData } = buildExpenseSummaryReport(expenses);

      const columns: ReportColumn[] = [
        { key: 'categoryName', header: 'Expense Category', headerKey: 'reports.columns.categoryName', type: 'text' },
        { key: 'transactionCount', header: 'Transactions', headerKey: 'reports.columns.transactionCount', type: 'number', align: 'center' },
        { key: 'totalPaise', header: 'Total Expense', headerKey: 'reports.columns.totalAmount', type: 'currency', align: 'right' },
        { key: 'percentage', header: 'Share %', headerKey: 'reports.columns.percentage', type: 'text', align: 'center' },
      ];

      return {
        reportType,
        title: 'Society Expense Summary Report',
        titleKey: 'reports.titles.expense_summary',
        generatedAt: now,
        financialYear: filter.financialYear,
        filter,
        summaryMetrics,
        columns,
        rows,
        chartData,
      };
    }

    case 'income_vs_expense': {
      const paymentsSnap = await adminDb
        .collection('payments')
        .where('paymentDate', '>=', fyInfo.startDateStr)
        .where('paymentDate', '<=', fyInfo.endDateStr)
        .get();
      const payments = paymentsSnap.docs.map((d) => ({ id: d.id, ...d.data() }));

      const incomeSnap = await adminDb
        .collection('income_records')
        .where('date', '>=', fyInfo.startDateStr)
        .where('date', '<=', fyInfo.endDateStr)
        .get();
      const incomes = incomeSnap.docs.map((d) => ({ id: d.id, ...d.data() }));

      const expensesSnap = await adminDb
        .collection('expense_records')
        .where('expenseDate', '>=', fyInfo.startDateStr)
        .where('expenseDate', '<=', fyInfo.endDateStr)
        .get();
      const expenses = expensesSnap.docs.map((d) => ({ id: d.id, ...d.data() }));

      const { rows, summaryMetrics, chartData } = buildIncomeVsExpenseReport(
        fyInfo.months,
        payments,
        incomes,
        expenses
      );

      const columns: ReportColumn[] = [
        { key: 'period', header: 'Month', headerKey: 'reports.columns.period', type: 'text' },
        { key: 'incomePaise', header: 'Cash Inflow', headerKey: 'reports.columns.income', type: 'currency', align: 'right' },
        { key: 'expensePaise', header: 'Cash Outflow', headerKey: 'reports.columns.expense', type: 'currency', align: 'right' },
        { key: 'netPaise', header: 'Net Cash Flow', headerKey: 'reports.columns.netFlow', type: 'currency', align: 'right' },
        { key: 'status', header: 'Status', headerKey: 'reports.columns.status', type: 'badge', align: 'center' },
      ];

      return {
        reportType,
        title: 'Income vs Expenses Comparison Report',
        titleKey: 'reports.titles.income_vs_expense',
        generatedAt: now,
        financialYear: filter.financialYear,
        filter,
        summaryMetrics,
        columns,
        rows,
        chartData,
      };
    }

    case 'category_wise_expenses': {
      let query: FirebaseFirestore.Query = adminDb
        .collection('expense_records')
        .where('expenseDate', '>=', fyInfo.startDateStr)
        .where('expenseDate', '<=', fyInfo.endDateStr);

      if (filter.categoryId) {
        query = query.where('categoryId', '==', filter.categoryId);
      }

      const snap = await query.get();
      const expenses = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
        .filter((e: any) => e.status !== 'REVERSED')
        .sort((a: any, b: any) => b.expenseDate.localeCompare(a.expenseDate));

      let totalExpenses: Paise = 0;
      const rows = expenses.map((e: any) => {
        totalExpenses += e.amountPaise || 0;
        return {
          id: e.id,
          expenseDate: e.expenseDate,
          categoryName: e.categoryName,
          vendorName: e.vendorName || '-',
          billNumber: e.billNumber || '-',
          paymentMode: (e.paymentMode || '').toUpperCase(),
          description: e.description,
          amountPaise: e.amountPaise,
        };
      });

      const summaryMetrics = [
        { label: 'Total Expense Amount', labelKey: 'reports.metrics.totalExpenses', value: formatPaiseToRupees(totalExpenses), isCurrency: true, paiseValue: totalExpenses },
        { label: 'Number of Entries', labelKey: 'reports.metrics.expenseCount', value: rows.length },
      ];

      const columns: ReportColumn[] = [
        { key: 'expenseDate', header: 'Date', headerKey: 'reports.columns.date', type: 'date' },
        { key: 'categoryName', header: 'Category', headerKey: 'reports.columns.categoryName', type: 'text' },
        { key: 'vendorName', header: 'Vendor / Payee', headerKey: 'reports.columns.vendorName', type: 'text' },
        { key: 'billNumber', header: 'Bill No', headerKey: 'reports.columns.billNumber', type: 'text' },
        { key: 'paymentMode', header: 'Mode', headerKey: 'reports.columns.paymentMode', type: 'text', align: 'center' },
        { key: 'description', header: 'Description', headerKey: 'reports.columns.description', type: 'text' },
        { key: 'amountPaise', header: 'Amount', headerKey: 'reports.columns.amount', type: 'currency', align: 'right' },
      ];

      return {
        reportType,
        title: 'Category-wise Expenses Detailed Report',
        titleKey: 'reports.titles.category_wise_expenses',
        generatedAt: now,
        financialYear: filter.financialYear,
        filter,
        summaryMetrics,
        columns,
        rows,
      };
    }

    case 'advance_payment_balances': {
      const snap = await adminDb.collection('advance_credits').get();
      const flatsSnap = await adminDb.collection('flats').get();
      const flatMap = new Map<string, any>();
      flatsSnap.docs.forEach((d) => flatMap.set(d.id, d.data()));

      const activeAdvances = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .filter((a: any) => (a.balancePaise || 0) > 0);

      let totalAdvanceHeld: Paise = 0;
      let totalConsumed: Paise = 0;

      const rows = activeAdvances.map((adv: any) => {
        const flat = flatMap.get(adv.flatId) || {};
        totalAdvanceHeld += adv.balancePaise || 0;
        totalConsumed += adv.consumedPaise || 0;

        return {
          id: adv.id,
          flatNumber: flat.flatNumber || adv.flatId,
          block: flat.block || '-',
          ownerName: flat.ownerName || '-',
          receiptNumber: adv.receiptNumber || '-',
          originalPaise: adv.amountPaise || 0,
          consumedPaise: adv.consumedPaise || 0,
          balancePaise: adv.balancePaise || 0,
          createdAt: (adv.createdAt || '').slice(0, 10),
        };
      }).sort((a, b) => b.balancePaise - a.balancePaise);

      const summaryMetrics = [
        { label: 'Total Advance Held', labelKey: 'reports.metrics.totalAdvanceHeld', value: formatPaiseToRupees(totalAdvanceHeld), isCurrency: true, paiseValue: totalAdvanceHeld },
        { label: 'Active Advance Accounts', labelKey: 'reports.metrics.activeAdvanceAccounts', value: rows.length },
        { label: 'Already Consumed', labelKey: 'reports.metrics.alreadyConsumed', value: formatPaiseToRupees(totalConsumed), isCurrency: true, paiseValue: totalConsumed },
      ];

      const columns: ReportColumn[] = [
        { key: 'flatNumber', header: 'Flat', headerKey: 'reports.columns.flatNumber', type: 'text' },
        { key: 'block', header: 'Wing', headerKey: 'reports.columns.block', type: 'text', align: 'center' },
        { key: 'ownerName', header: 'Owner Name', headerKey: 'reports.columns.ownerName', type: 'text' },
        { key: 'receiptNumber', header: 'Receipt No', headerKey: 'reports.columns.receiptNumber', type: 'text' },
        { key: 'createdAt', header: 'Date Received', headerKey: 'reports.columns.date', type: 'date' },
        { key: 'originalPaise', header: 'Original Advance', headerKey: 'reports.columns.originalAdvance', type: 'currency', align: 'right' },
        { key: 'consumedPaise', header: 'Consumed', headerKey: 'reports.columns.consumed', type: 'currency', align: 'right' },
        { key: 'balancePaise', header: 'Available Balance', headerKey: 'reports.columns.balance', type: 'currency', align: 'right' },
      ];

      return {
        reportType,
        title: 'Advance Payment Balances Report',
        titleKey: 'reports.titles.advance_payment_balances',
        generatedAt: now,
        financialYear: filter.financialYear,
        filter,
        summaryMetrics,
        columns,
        rows,
      };
    }

    case 'special_charges_collection': {
      const snap = await adminDb.collection('special_charges').get();
      const charges = snap.docs.map((d) => ({ id: d.id, ...d.data() }));

      let totalAssessed: Paise = 0;
      let totalCollected: Paise = 0;

      const rows = charges.map((c: any) => {
        totalAssessed += c.totalAssessedPaise || 0;
        totalCollected += c.totalCollectedPaise || 0;
        const pending = (c.totalAssessedPaise || 0) - (c.totalCollectedPaise || 0);
        const percent = (c.totalAssessedPaise || 0) > 0
          ? Math.round(((c.totalCollectedPaise || 0) / c.totalAssessedPaise) * 100 * 10) / 10
          : 0;

        return {
          id: c.id,
          title: c.title,
          targetType: c.targetType,
          ratePaise: c.amountPaise,
          assessedPaise: c.totalAssessedPaise || 0,
          collectedPaise: c.totalCollectedPaise || 0,
          pendingPaise: pending,
          collectionPercent: `${percent}%`,
          status: c.status,
        };
      });

      const totalPending = totalAssessed - totalCollected;

      const summaryMetrics = [
        { label: 'Total Assessed', labelKey: 'reports.metrics.totalAssessed', value: formatPaiseToRupees(totalAssessed), isCurrency: true, paiseValue: totalAssessed },
        { label: 'Total Collected', labelKey: 'reports.metrics.totalCollected', value: formatPaiseToRupees(totalCollected), isCurrency: true, paiseValue: totalCollected },
        { label: 'Pending Collection', labelKey: 'reports.metrics.pendingCollection', value: formatPaiseToRupees(totalPending), isCurrency: true, paiseValue: totalPending },
      ];

      const columns: ReportColumn[] = [
        { key: 'title', header: 'Charge Title', headerKey: 'reports.columns.title', type: 'text' },
        { key: 'targetType', header: 'Target', headerKey: 'reports.columns.target', type: 'badge', align: 'center' },
        { key: 'ratePaise', header: 'Rate / Flat', headerKey: 'reports.columns.ratePerFlat', type: 'currency', align: 'right' },
        { key: 'assessedPaise', header: 'Total Assessed', headerKey: 'reports.columns.assessed', type: 'currency', align: 'right' },
        { key: 'collectedPaise', header: 'Collected', headerKey: 'reports.columns.collectedAmount', type: 'currency', align: 'right' },
        { key: 'pendingPaise', header: 'Pending', headerKey: 'reports.columns.outstanding', type: 'currency', align: 'right' },
        { key: 'collectionPercent', header: 'Collection %', headerKey: 'reports.columns.collectionPercent', type: 'text', align: 'center' },
      ];

      return {
        reportType,
        title: 'Special Charges Collection Report',
        titleKey: 'reports.titles.special_charges_collection',
        generatedAt: now,
        financialYear: filter.financialYear,
        filter,
        summaryMetrics,
        columns,
        rows,
      };
    }

    case 'late_penalty_report': {
      const snap = await adminDb.collection('bills').where('latePenaltyPaise', '>', 0).get();
      const penaltyBills = snap.docs.map((d) => ({ id: d.id, ...d.data() }));

      const flatsSnap = await adminDb.collection('flats').get();
      const flatMap = new Map<string, any>();
      flatsSnap.docs.forEach((d) => flatMap.set(d.id, d.data()));

      let totalPenalties: Paise = 0;
      const rows = penaltyBills.map((b: any) => {
        const flat = flatMap.get(b.flatId) || {};
        totalPenalties += b.latePenaltyPaise || 0;

        return {
          id: b.id,
          flatNumber: flat.flatNumber || b.flatId,
          block: flat.block || '-',
          ownerName: flat.ownerName || '-',
          billingPeriod: b.billingPeriod,
          dueDate: b.dueDate,
          penaltyPaise: b.latePenaltyPaise,
          billStatus: b.status,
        };
      });

      const summaryMetrics = [
        { label: 'Total Penalties Assessed', labelKey: 'reports.metrics.totalPenalties', value: formatPaiseToRupees(totalPenalties), isCurrency: true, paiseValue: totalPenalties },
        { label: 'Penalized Bills Count', labelKey: 'reports.metrics.penalizedBills', value: rows.length },
      ];

      const columns: ReportColumn[] = [
        { key: 'flatNumber', header: 'Flat', headerKey: 'reports.columns.flatNumber', type: 'text' },
        { key: 'block', header: 'Wing', headerKey: 'reports.columns.block', type: 'text', align: 'center' },
        { key: 'ownerName', header: 'Owner Name', headerKey: 'reports.columns.ownerName', type: 'text' },
        { key: 'billingPeriod', header: 'Period', headerKey: 'reports.columns.period', type: 'text' },
        { key: 'dueDate', header: 'Due Date', headerKey: 'reports.columns.dueDate', type: 'date' },
        { key: 'penaltyPaise', header: 'Penalty Assessed', headerKey: 'reports.columns.penaltyAmount', type: 'currency', align: 'right' },
        { key: 'billStatus', header: 'Status', headerKey: 'reports.columns.status', type: 'badge', align: 'center' },
      ];

      return {
        reportType,
        title: 'Late Penalty Assessment Report',
        titleKey: 'reports.titles.late_penalty_report',
        generatedAt: now,
        financialYear: filter.financialYear,
        filter,
        summaryMetrics,
        columns,
        rows,
      };
    }

    case 'financial_year_summary': {
      // Ledger-based authoritative statement for the FY
      const ledgerSnap = await adminDb
        .collection('ledger_entries')
        .orderBy('timestamp', 'asc')
        .get();

      const allEntries = ledgerSnap.docs.map((d) => ({ id: d.id, ...d.data() }));

      // Opening balance: balanceBefore the first entry of the FY
      let openingBalancePaise: Paise = 0;
      let closingBalancePaise: Paise = 0;
      let fyInflowsPaise: Paise = 0;
      let fyOutflowsPaise: Paise = 0;

      for (const entry of allEntries as any[]) {
        const entryDate = (entry.timestamp || '').slice(0, 10);
        if (entryDate < fyInfo.startDateStr) {
          openingBalancePaise = entry.balanceAfterPaise || 0;
        } else if (entryDate <= fyInfo.endDateStr) {
          if (entry.signedAmountPaise > 0) {
            fyInflowsPaise += entry.signedAmountPaise;
          } else if (entry.signedAmountPaise < 0) {
            fyOutflowsPaise += Math.abs(entry.signedAmountPaise);
          }
          closingBalancePaise = entry.balanceAfterPaise || 0;
        }
      }

      // If no entries in FY yet, closing = opening
      if (closingBalancePaise === 0 && openingBalancePaise > 0) {
        closingBalancePaise = openingBalancePaise;
      }

      // Bills outstanding at end of FY
      const billsSnap = await adminDb.collection('bills').get();
      let totalOutstandingPaise: Paise = 0;
      billsSnap.docs.forEach((d) => {
        const b = d.data();
        if (b.status !== 'CANCELLED') {
          totalOutstandingPaise += b.balanceAmountPaise || 0;
        }
      });

      // Advances active at end of FY
      const advSnap = await adminDb.collection('advance_credits').get();
      let totalAdvancesHeldPaise: Paise = 0;
      advSnap.docs.forEach((d) => {
        totalAdvancesHeldPaise += d.data().balancePaise || 0;
      });

      const rows = [
        { item: 'Opening Cash & Bank Balance', note: `As of ${fyInfo.startDateStr}`, amountPaise: openingBalancePaise, type: 'balance' },
        { item: 'Total Cash Inflows (Receipts)', note: 'Maintenance, advances, other income', amountPaise: fyInflowsPaise, type: 'inflow' },
        { item: 'Total Cash Outflows (Expenses)', note: 'All society operating payments', amountPaise: -fyOutflowsPaise, type: 'outflow' },
        { item: 'Net Operating Surplus / (Deficit)', note: 'Cash receipts minus disbursements', amountPaise: fyInflowsPaise - fyOutflowsPaise, type: 'net' },
        { item: 'Closing Cash & Bank Balance', note: `As of ${fyInfo.endDateStr}`, amountPaise: closingBalancePaise, type: 'balance' },
        { item: 'Total Outstanding Receivables', note: 'Unpaid bills and late fees', amountPaise: totalOutstandingPaise, type: 'memo' },
        { item: 'Advance Maintenance Liability', note: 'Prepaid funds credited to members', amountPaise: totalAdvancesHeldPaise, type: 'memo' },
      ];

      const summaryMetrics = [
        { label: 'Opening Balance', labelKey: 'reports.metrics.openingBalance', value: formatPaiseToRupees(openingBalancePaise), isCurrency: true, paiseValue: openingBalancePaise },
        { label: 'Closing Available Cash', labelKey: 'reports.metrics.closingBalance', value: formatPaiseToRupees(closingBalancePaise), isCurrency: true, paiseValue: closingBalancePaise },
        { label: 'Net Change', labelKey: 'reports.metrics.netChange', value: formatPaiseToRupees(fyInflowsPaise - fyOutflowsPaise), isCurrency: true, paiseValue: fyInflowsPaise - fyOutflowsPaise },
        { label: 'Outstanding Receivables', labelKey: 'reports.metrics.totalOutstanding', value: formatPaiseToRupees(totalOutstandingPaise), isCurrency: true, paiseValue: totalOutstandingPaise },
      ];

      const columns: ReportColumn[] = [
        { key: 'item', header: 'Financial Statement Line Item', headerKey: 'reports.columns.statementLine', type: 'text' },
        { key: 'note', header: 'Accounting Note', headerKey: 'reports.columns.note', type: 'text' },
        { key: 'amountPaise', header: 'Amount', headerKey: 'reports.columns.amount', type: 'currency', align: 'right' },
      ];

      return {
        reportType,
        title: `Financial Year Summary Statement (${fyInfo.label})`,
        titleKey: 'reports.titles.financial_year_summary',
        generatedAt: now,
        financialYear: filter.financialYear,
        filter,
        summaryMetrics,
        columns,
        rows,
      };
    }

    case 'payment_mode_report': {
      const paymentsSnap = await adminDb
        .collection('payments')
        .where('paymentDate', '>=', fyInfo.startDateStr)
        .where('paymentDate', '<=', fyInfo.endDateStr)
        .get();
      const payments = paymentsSnap.docs.map((d) => d.data());

      const incomesSnap = await adminDb
        .collection('income_records')
        .where('date', '>=', fyInfo.startDateStr)
        .where('date', '<=', fyInfo.endDateStr)
        .get();
      const incomes = incomesSnap.docs.map((d) => d.data());

      const modeMap = new Map<string, { count: number; totalPaise: Paise }>();
      const modes = ['cash', 'upi', 'bank_transfer', 'cheque'];
      modes.forEach((m) => modeMap.set(m, { count: 0, totalPaise: 0 }));

      for (const p of payments) {
        if (p.status === 'REVERSED') continue;
        const m = p.paymentMode || 'cash';
        const cur = modeMap.get(m) || { count: 0, totalPaise: 0 };
        cur.count++;
        cur.totalPaise += p.totalAmountPaise || 0;
        modeMap.set(m, cur);
      }

      for (const inc of incomes) {
        if (inc.status === 'REVERSED') continue;
        const m = inc.paymentMode || 'cash';
        const cur = modeMap.get(m) || { count: 0, totalPaise: 0 };
        cur.count++;
        cur.totalPaise += inc.amountPaise || 0;
        modeMap.set(m, cur);
      }

      let grandTotal: Paise = 0;
      let totalTx = 0;
      modeMap.forEach((v) => {
        grandTotal += v.totalPaise;
        totalTx += v.count;
      });

      const rows = modes.map((m) => {
        const v = modeMap.get(m)!;
        const percent = grandTotal > 0
          ? Math.round((v.totalPaise / grandTotal) * 100 * 10) / 10
          : 0;

        return {
          paymentMode: m.toUpperCase(),
          count: v.count,
          totalPaise: v.totalPaise,
          percentage: `${percent}%`,
        };
      });

      const summaryMetrics = [
        { label: 'Total Collections', labelKey: 'reports.metrics.totalCollected', value: formatPaiseToRupees(grandTotal), isCurrency: true, paiseValue: grandTotal },
        { label: 'Total Transactions', labelKey: 'reports.metrics.totalTransactions', value: totalTx },
      ];

      const columns: ReportColumn[] = [
        { key: 'paymentMode', header: 'Payment Mode', headerKey: 'reports.columns.paymentMode', type: 'badge', align: 'center' },
        { key: 'count', header: 'Transaction Count', headerKey: 'reports.columns.transactionCount', type: 'number', align: 'center' },
        { key: 'totalPaise', header: 'Total Collected', headerKey: 'reports.columns.totalAmount', type: 'currency', align: 'right' },
        { key: 'percentage', header: 'Share of Collections %', headerKey: 'reports.columns.percentage', type: 'text', align: 'center' },
      ];

      return {
        reportType,
        title: 'Payment Mode Distribution Report',
        titleKey: 'reports.titles.payment_mode_report',
        generatedAt: now,
        financialYear: filter.financialYear,
        filter,
        summaryMetrics,
        columns,
        rows,
      };
    }

    case 'member_payment_history': {
      let query: FirebaseFirestore.Query = adminDb.collection('payments');
      if (filter.flatId) {
        query = query.where('flatId', '==', filter.flatId);
      }

      const snap = await query.get();
      const payments = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
        .filter((p: any) => isDateInFinancialYear(p.paymentDate || '', filter.financialYear))
        .sort((a: any, b: any) => b.paymentDate.localeCompare(a.paymentDate));

      const flatsSnap = await adminDb.collection('flats').get();
      const flatMap = new Map<string, any>();
      flatsSnap.docs.forEach((d) => flatMap.set(d.id, d.data()));

      let totalCollected: Paise = 0;
      const rows = payments.map((p: any) => {
        const flat = flatMap.get(p.flatId) || {};
        if (p.status !== 'REVERSED') {
          totalCollected += p.totalAmountPaise || 0;
        }

        return {
          id: p.id,
          paymentDate: p.paymentDate,
          receiptNumber: p.receiptNumber,
          flatNumber: flat.flatNumber || p.flatId,
          ownerName: flat.ownerName || '-',
          paymentMode: (p.paymentMode || '').toUpperCase(),
          referenceNumber: p.referenceNumber || '-',
          totalAmountPaise: p.totalAmountPaise,
          allocatedPaise: p.allocatedAmountPaise || 0,
          advancePaise: p.advanceAmountPaise || 0,
          status: p.status,
        };
      });

      const summaryMetrics = [
        { label: 'Total Received in Period', labelKey: 'reports.metrics.totalCollected', value: formatPaiseToRupees(totalCollected), isCurrency: true, paiseValue: totalCollected },
        { label: 'Payments Recorded', labelKey: 'reports.metrics.paymentCount', value: rows.length },
      ];

      const columns: ReportColumn[] = [
        { key: 'paymentDate', header: 'Date', headerKey: 'reports.columns.date', type: 'date' },
        { key: 'receiptNumber', header: 'Receipt No', headerKey: 'reports.columns.receiptNumber', type: 'text' },
        { key: 'flatNumber', header: 'Flat', headerKey: 'reports.columns.flatNumber', type: 'text' },
        { key: 'ownerName', header: 'Owner Name', headerKey: 'reports.columns.ownerName', type: 'text' },
        { key: 'paymentMode', header: 'Mode', headerKey: 'reports.columns.paymentMode', type: 'badge', align: 'center' },
        { key: 'referenceNumber', header: 'Ref / Cheque No', headerKey: 'reports.columns.referenceNumber', type: 'text' },
        { key: 'totalAmountPaise', header: 'Total Paid', headerKey: 'reports.columns.totalAmount', type: 'currency', align: 'right' },
        { key: 'allocatedPaise', header: 'Allocated to Dues', headerKey: 'reports.columns.allocated', type: 'currency', align: 'right' },
        { key: 'advancePaise', header: 'Carried as Advance', headerKey: 'reports.columns.advanceBalance', type: 'currency', align: 'right' },
        { key: 'status', header: 'Status', headerKey: 'reports.columns.status', type: 'badge', align: 'center' },
      ];

      return {
        reportType,
        title: 'Member Payment History Report',
        titleKey: 'reports.titles.member_payment_history',
        generatedAt: now,
        financialYear: filter.financialYear,
        filter,
        summaryMetrics,
        columns,
        rows,
      };
    }

    case 'opening_dues_recovery': {
      const snap = await adminDb.collection('flats').where('openingDuesPaise', '>', 0).get();
      const flats = snap.docs.map((d) => ({ id: d.id, ...d.data() }));

      // Find opening dues bills
      const billsSnap = await adminDb.collection('bills').where('billType', '==', 'OPENING_DUES').get();
      const openingBillsMap = new Map<string, any>();
      billsSnap.docs.forEach((d) => openingBillsMap.set(d.data().flatId, d.data()));

      let totalOpening: Paise = 0;
      let totalRecovered: Paise = 0;

      const rows = flats.map((f: any) => {
        const bill = openingBillsMap.get(f.id) || {};
        const opening = f.openingDuesPaise || 0;
        const recovered = bill.paidAmountPaise || 0;
        const remaining = bill.balanceAmountPaise !== undefined ? bill.balanceAmountPaise : opening;

        totalOpening += opening;
        totalRecovered += recovered;

        return {
          id: f.id,
          flatNumber: f.flatNumber,
          block: f.block || '-',
          ownerName: f.ownerName || '-',
          openingPaise: opening,
          recoveredPaise: recovered,
          remainingPaise: remaining,
          status: remaining === 0 ? 'Fully Cleared' : (recovered > 0 ? 'Partially Paid' : 'Pending'),
        };
      });

      const totalRemaining = totalOpening - totalRecovered;

      const summaryMetrics = [
        { label: 'Initial Opening Dues', labelKey: 'reports.metrics.initialOpeningDues', value: formatPaiseToRupees(totalOpening), isCurrency: true, paiseValue: totalOpening },
        { label: 'Total Recovered', labelKey: 'reports.metrics.recoveredAmount', value: formatPaiseToRupees(totalRecovered), isCurrency: true, paiseValue: totalRecovered },
        { label: 'Remaining Balance', labelKey: 'reports.metrics.remainingDues', value: formatPaiseToRupees(totalRemaining), isCurrency: true, paiseValue: totalRemaining },
      ];

      const columns: ReportColumn[] = [
        { key: 'flatNumber', header: 'Flat', headerKey: 'reports.columns.flatNumber', type: 'text' },
        { key: 'block', header: 'Wing', headerKey: 'reports.columns.block', type: 'text', align: 'center' },
        { key: 'ownerName', header: 'Owner Name', headerKey: 'reports.columns.ownerName', type: 'text' },
        { key: 'openingPaise', header: 'Original Opening Dues', headerKey: 'reports.columns.openingDues', type: 'currency', align: 'right' },
        { key: 'recoveredPaise', header: 'Recovered Amount', headerKey: 'reports.columns.recovered', type: 'currency', align: 'right' },
        { key: 'remainingPaise', header: 'Remaining Dues', headerKey: 'reports.columns.outstanding', type: 'currency', align: 'right' },
        { key: 'status', header: 'Recovery Status', headerKey: 'reports.columns.status', type: 'badge', align: 'center' },
      ];

      return {
        reportType,
        title: 'Opening Dues Recovery Report',
        titleKey: 'reports.titles.opening_dues_recovery',
        generatedAt: now,
        financialYear: filter.financialYear,
        filter,
        summaryMetrics,
        columns,
        rows,
      };
    }

    case 'transaction_reversals': {
      const snap = await adminDb.collection('ledger_entries').where('entryType', '==', 'REVERSAL').get();
      const reversals = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
        .filter((r: any) => isDateInFinancialYear((r.timestamp || '').slice(0, 10), filter.financialYear))
        .sort((a: any, b: any) => (b.timestamp || '').localeCompare(a.timestamp || ''));

      let totalReversedValue: Paise = 0;
      const rows = reversals.map((r: any) => {
        const absVal = Math.abs(r.signedAmountPaise || 0);
        totalReversedValue += absVal;

        return {
          id: r.id,
          timestamp: (r.timestamp || '').slice(0, 19).replace('T', ' '),
          sourceType: r.sourceType,
          sourceId: r.sourceId,
          reversalOf: r.reversalOf,
          reversedAmountPaise: absVal,
          direction: r.signedAmountPaise > 0 ? 'Restored Inflow' : 'Restored Outflow',
          notes: r.notes || '-',
        };
      });

      const summaryMetrics = [
        { label: 'Reversed Transactions', labelKey: 'reports.metrics.reversalsCount', value: rows.length },
        { label: 'Total Reversal Value', labelKey: 'reports.metrics.reversalValue', value: formatPaiseToRupees(totalReversedValue), isCurrency: true, paiseValue: totalReversedValue },
      ];

      const columns: ReportColumn[] = [
        { key: 'timestamp', header: 'Timestamp (Asia/Kolkata)', headerKey: 'reports.columns.timestamp', type: 'text' },
        { key: 'sourceType', header: 'Transaction Type', headerKey: 'reports.columns.sourceType', type: 'badge', align: 'center' },
        { key: 'sourceId', header: 'Source ID', headerKey: 'reports.columns.sourceId', type: 'text' },
        { key: 'reversalOf', header: 'Reversed Entry ID', headerKey: 'reports.columns.reversalOf', type: 'text' },
        { key: 'reversedAmountPaise', header: 'Reversed Value', headerKey: 'reports.columns.amount', type: 'currency', align: 'right' },
        { key: 'direction', header: 'Cash Impact', headerKey: 'reports.columns.direction', type: 'text', align: 'center' },
        { key: 'notes', header: 'Audit Note', headerKey: 'reports.columns.notes', type: 'text' },
      ];

      return {
        reportType,
        title: 'Transaction Compensating Reversals Audit Report',
        titleKey: 'reports.titles.transaction_reversals',
        generatedAt: now,
        financialYear: filter.financialYear,
        filter,
        summaryMetrics,
        columns,
        rows,
      };
    }

    default:
      throw new Error(`Unsupported report type: "${reportType}".`);
  }
}
