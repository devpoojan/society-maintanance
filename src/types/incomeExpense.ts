import { Paise } from '@/lib/formatting/currency';
import { PaymentMode } from './payment';

export type EntryStatus = 'POSTED' | 'REVERSED';

export interface FinanceCategory {
  id: string; // e.g. inc_cat_parking, exp_cat_electricity
  name: string;
  type: 'INCOME' | 'EXPENSE';
  isDefault: boolean;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: string;
}

export interface IncomeRecord {
  id: string; // income_${timestamp}_${rand}
  title: string;
  categoryId: string;
  categoryName: string;
  amountPaise: Paise;
  incomeDate: string; // YYYY-MM-DD
  paymentMode: PaymentMode;
  referenceNumber: string | null;
  description?: string;
  attachmentPath?: string | null;
  status: EntryStatus;
  reversalReason?: string;
  reversedAt?: string;
  reversedBy?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface ExpenseRecord {
  id: string; // expense_${timestamp}_${rand}
  title: string;
  categoryId: string;
  categoryName: string;
  amountPaise: Paise;
  expenseDate: string; // YYYY-MM-DD
  vendorName: string | null;
  paymentMode: PaymentMode;
  referenceNumber: string | null;
  description?: string;
  attachmentPath?: string | null;
  status: EntryStatus;
  reversalReason?: string;
  reversedAt?: string;
  reversedBy?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}
