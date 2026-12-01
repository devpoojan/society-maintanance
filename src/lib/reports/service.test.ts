import { describe, it, expect } from 'vitest';
import {
  buildMonthlyMaintenanceReport,
  buildFlatWiseOutstandingReport,
  buildIncomeSummaryReport,
  buildExpenseSummaryReport,
  buildIncomeVsExpenseReport,
} from './service';
import { generateReportExcelBuffer } from './excel';
import { ReportResult } from '@/types/reports';
import * as XLSX from 'xlsx';

describe('Reports Service Aggregations', () => {
  const months = ['2026-04', '2026-05', '2026-06'];

  it('aggregates monthly maintenance collection correctly', () => {
    const bills = [
      { billingPeriod: '2026-04', totalAmountPaise: 200000, paidAmountPaise: 200000, balanceAmountPaise: 0, status: 'PAID' },
      { billingPeriod: '2026-04', totalAmountPaise: 250000, paidAmountPaise: 100000, balanceAmountPaise: 150000, status: 'PARTIALLY_PAID' },
      { billingPeriod: '2026-05', totalAmountPaise: 200000, paidAmountPaise: 0, balanceAmountPaise: 200000, status: 'PENDING' },
      { billingPeriod: '2026-05', totalAmountPaise: 100000, paidAmountPaise: 0, balanceAmountPaise: 100000, status: 'CANCELLED' }, // Cancelled should be ignored
    ];

    const result = buildMonthlyMaintenanceReport(months, bills);
    expect(result.rows).toHaveLength(3);

    // April: 450000 billed, 300000 collected, 150000 balance
    expect(result.rows[0].period).toBe('2026-04');
    expect(result.rows[0].billedPaise).toBe(450000);
    expect(result.rows[0].collectedPaise).toBe(300000);
    expect(result.rows[0].balancePaise).toBe(150000);
    expect(result.rows[0].collectionPercent).toBe('66.7%');

    // May: 200000 billed, 0 collected (cancelled ignored)
    expect(result.rows[1].period).toBe('2026-05');
    expect(result.rows[1].billedPaise).toBe(200000);
    expect(result.rows[1].collectedPaise).toBe(0);

    // Summary metrics exist
    expect(result.summaryMetrics).toHaveLength(4);
    expect(result.summaryMetrics[0].paiseValue).toBe(650000); // Total Billed
    expect(result.summaryMetrics[1].paiseValue).toBe(300000); // Total Collected
  });

  it('aggregates flat-wise outstanding dues including advances and special charges', () => {
    const flats = [
      { id: 'F1', flatNumber: '101', block: 'A', ownerName: 'Ramesh', openingDuesPaise: 50000 },
      { id: 'F2', flatNumber: '102', block: 'A', ownerName: 'Suresh', openingDuesPaise: 0 },
    ];

    const bills = [
      { flatId: 'F1', billType: 'MONTHLY_MAINTENANCE', baseAmountPaise: 200000, paidAmountPaise: 0, balanceAmountPaise: 200000, latePenaltyPaise: 5000 },
      { flatId: 'F2', billType: 'SPECIAL_CHARGE', baseAmountPaise: 50000, paidAmountPaise: 50000, balanceAmountPaise: 0 },
    ];

    const advances = [
      { flatId: 'F2', balancePaise: 120000 },
    ];

    const result = buildFlatWiseOutstandingReport(flats, bills, advances);
    expect(result.rows).toHaveLength(2);

    const f1Row = result.rows.find((r) => r.flatId === 'F1');
    expect(f1Row).toBeDefined();
    expect(f1Row.openingDuesPaise).toBe(50000);
    expect(f1Row.maintenanceBilledPaise).toBe(200000);
    expect(f1Row.penaltiesPaise).toBe(5000);
    expect(f1Row.outstandingPaise).toBe(200000);
    expect(f1Row.advanceBalancePaise).toBe(0);

    const f2Row = result.rows.find((r) => r.flatId === 'F2');
    expect(f2Row).toBeDefined();
    expect(f2Row.specialChargesPaise).toBe(50000);
    expect(f2Row.outstandingPaise).toBe(0);
    expect(f2Row.advanceBalancePaise).toBe(120000);
  });

  it('aggregates income and expense categories accurately', () => {
    const incomes = [
      { categoryName: 'Bank Interest', amountPaise: 150000, status: 'POSTED' },
      { categoryName: 'Hall Booking', amountPaise: 50000, status: 'POSTED' },
      { categoryName: 'Reversed Income', amountPaise: 20000, status: 'REVERSED' },
    ];

    const payments = [
      { totalAmountPaise: 500000, status: 'CONFIRMED' },
    ];

    const incResult = buildIncomeSummaryReport(incomes, payments);
    expect(incResult.summaryMetrics[0].paiseValue).toBe(700000); // 150000 + 50000 + 500000 (reversed excluded)

    const expenses = [
      { categoryName: 'Security Salary', amountPaise: 250000, status: 'POSTED' },
      { categoryName: 'Electricity', amountPaise: 120000, status: 'POSTED' },
      { categoryName: 'Cancelled Work', amountPaise: 100000, status: 'REVERSED' },
    ];

    const expResult = buildExpenseSummaryReport(expenses);
    expect(expResult.summaryMetrics[0].paiseValue).toBe(370000); // 250000 + 120000
    expect(expResult.rows).toHaveLength(2);
  });

  it('calculates monthly net cash flows in Income vs Expense report', () => {
    const payments = [
      { paymentDate: '2026-04-10', totalAmountPaise: 300000, status: 'CONFIRMED' },
    ];
    const incomes = [
      { date: '2026-04-15', amountPaise: 50000, status: 'POSTED' },
    ];
    const expenses = [
      { expenseDate: '2026-04-20', amountPaise: 150000, status: 'POSTED' },
      { expenseDate: '2026-05-05', amountPaise: 200000, status: 'POSTED' },
    ];

    const result = buildIncomeVsExpenseReport(months, payments, incomes, expenses);

    // April: Income 350000, Expense 150000, Net 200000 (Surplus)
    expect(result.rows[0].period).toBe('2026-04');
    expect(result.rows[0].incomePaise).toBe(350000);
    expect(result.rows[0].expensePaise).toBe(150000);
    expect(result.rows[0].netPaise).toBe(200000);
    expect(result.rows[0].status).toBe('Surplus');

    // May: Income 0, Expense 200000, Net -200000 (Deficit)
    expect(result.rows[1].period).toBe('2026-05');
    expect(result.rows[1].incomePaise).toBe(0);
    expect(result.rows[1].expensePaise).toBe(200000);
    expect(result.rows[1].netPaise).toBe(-200000);
    expect(result.rows[1].status).toBe('Deficit');
  });

  it('generates a valid Excel spreadsheet buffer from report data', () => {
    const mockReport: ReportResult = {
      reportType: 'flat_wise_outstanding',
      title: 'Flat-wise Outstanding Dues Report',
      titleKey: 'reports.titles.flat_wise_outstanding',
      generatedAt: '2026-10-26T18:00:00.000Z',
      financialYear: '2026-27',
      filter: { financialYear: '2026-27' },
      summaryMetrics: [
        { label: 'Total Outstanding', labelKey: 'reports.metrics.totalOutstanding', value: '₹5,000.00', isCurrency: true, paiseValue: 500000 },
      ],
      columns: [
        { key: 'flatNumber', header: 'Flat', headerKey: 'reports.columns.flatNumber', type: 'text' },
        { key: 'outstandingPaise', header: 'Outstanding', headerKey: 'reports.columns.outstanding', type: 'currency' },
      ],
      rows: [
        { flatNumber: 'A-101', outstandingPaise: 500000 },
      ],
    };

    const buffer = generateReportExcelBuffer('Gokuldham Co-op Housing Society', mockReport);
    expect(buffer).toBeDefined();
    expect(buffer.length).toBeGreaterThan(100);

    // Read back with SheetJS to verify validity
    const workbook = XLSX.read(buffer, { type: 'buffer' });
    expect(workbook.SheetNames).toContain('Financial Report');
    const sheet = workbook.Sheets['Financial Report'];
    expect(sheet['A1'].v).toBe('GOKULDHAM CO-OP HOUSING SOCIETY');
    expect(sheet['A2'].v).toBe('Flat-wise Outstanding Dues Report');
  });
});
