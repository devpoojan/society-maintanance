/**
 * Financial Reports and Analytics Type Definitions.
 */

import { Paise } from '@/types/finance';

export type ReportType =
  | 'monthly_maintenance_collection'
  | 'flat_wise_outstanding'
  | 'income_summary'
  | 'expense_summary'
  | 'income_vs_expense'
  | 'category_wise_expenses'
  | 'advance_payment_balances'
  | 'special_charges_collection'
  | 'late_penalty_report'
  | 'financial_year_summary'
  | 'payment_mode_report'
  | 'member_payment_history'
  | 'opening_dues_recovery'
  | 'transaction_reversals';

export interface ReportFilter {
  financialYear: string; // e.g. "2026-27"
  startDate?: string; // YYYY-MM-DD
  endDate?: string; // YYYY-MM-DD
  block?: string; // e.g. "A"
  flatId?: string;
  categoryId?: string;
  paymentMode?: 'cash' | 'upi' | 'bank_transfer' | 'cheque';
  status?: string;
}

export type ReportColumnType = 'text' | 'currency' | 'number' | 'date' | 'badge';

export interface ReportColumn {
  key: string;
  header: string; // Header in English
  headerKey: string; // Localization key
  type: ReportColumnType;
  align?: 'left' | 'center' | 'right';
}

export interface ReportResult<T = Record<string, any>> {
  reportType: ReportType;
  title: string;
  titleKey: string;
  generatedAt: string; // ISO
  financialYear: string;
  filter: ReportFilter;
  summaryMetrics: {
    label: string;
    labelKey: string;
    value: string | number;
    isCurrency?: boolean;
    paiseValue?: Paise;
  }[];
  columns: ReportColumn[];
  rows: T[];
  chartData?: any[];
}
