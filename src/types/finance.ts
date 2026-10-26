import { Paise } from '@/lib/formatting/currency';

export type LedgerEntryType = 'OPENING' | 'RECEIPT' | 'PAYMENT' | 'ADJUSTMENT' | 'REVERSAL';
export type LedgerSourceType = 'OPENING_BALANCE' | 'MAINTENANCE_PAYMENT' | 'ADVANCE_PAYMENT' | 'OTHER_INCOME' | 'EXPENSE' | 'SPECIAL_CHARGE_PAYMENT' | 'PENALTY_PAYMENT' | 'MANUAL_ADJUSTMENT';

export interface LedgerEntry {
  entryId: string;
  transactionGroupId: string;
  sourceType: LedgerSourceType;
  sourceId: string;
  entryType: LedgerEntryType;
  amountPaise: Paise;
  signedAmountPaise: Paise; // Positive for cash inflows/opening, negative for cash outflows
  effectiveDate: string; // ISO date YYYY-MM-DD
  createdAt: string; // ISO timestamp
  createdBy: string; // User UID
  reversalOf: string | null;
  notes?: string;
}

export interface IdempotencyRecord {
  key: string;
  operationType: string;
  resultPayload: any;
  createdAt: string;
  createdBy: string;
}

export interface AuditLogEntry {
  auditId: string;
  actorUid: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  previousValues: Record<string, any> | null;
  newValues: Record<string, any> | null;
  reason: string | null;
  relatedTransactionId: string | null;
  createdAt: string;
}

export interface FinancialSummary {
  availableBalancePaise: Paise;
  openingBalancePaise: Paise;
  totalCollectedPaise: Paise;
  totalExpensesPaise: Paise;
  outstandingDuesPaise: Paise;
  advanceBalancePaise: Paise;
  updatedAt: string;
}

export interface ReconciliationReport {
  isReconciled: boolean;
  ledgerBalancePaise: Paise;
  summaryBalancePaise: Paise;
  discrepancyPaise: Paise;
  totalLedgerEntries: number;
  checks: {
    ledgerEqualsSummary: boolean;
    nonNegativeAdvanceBalances: boolean;
    billBalancesAccurate: boolean;
    receiptsUnique: boolean;
  };
  errors: string[];
  reconciledAt: string;
}
