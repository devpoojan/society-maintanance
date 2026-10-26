import { Paise } from '@/lib/formatting/currency';

export type PaymentMode = 'CASH' | 'UPI' | 'BANK_TRANSFER' | 'CHEQUE' | 'OTHER';
export type PaymentStatus = 'POSTED' | 'REVERSED';

export type PaymentAllocationTargetType =
  | 'MAINTENANCE'
  | 'SPECIAL_CHARGE'
  | 'PENALTY'
  | 'OPENING_DUE';

export interface PaymentAllocationItem {
  targetType: PaymentAllocationTargetType;
  targetId: string; // Bill ID, Special Charge Assessment ID, etc.
  amountPaise: Paise;
}

export interface PaymentRecord {
  id: string; // payment_${timestamp}_${rand}
  flatId: string;
  flatNumber: string;
  blockName?: string;
  memberUid: string | null;
  payerName: string;
  amountPaise: Paise; // Total cash collected
  allocatedPaise: Paise; // Sum of allocations
  advancePaise: Paise; // Excess directed to advance credit
  paymentDate: string; // YYYY-MM-DD
  paymentMode: PaymentMode;
  referenceNumber: string | null;
  notes?: string;
  receiptNumber: string; // e.g. REC-2026-00001
  status: PaymentStatus;
  idempotencyKey: string;
  reversalReason?: string;
  reversedAt?: string;
  reversedBy?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentAllocationRecord {
  id: string; // alloc_${paymentId}_${targetId}
  paymentId: string;
  flatId: string;
  targetType: PaymentAllocationTargetType;
  targetId: string;
  amountPaise: Paise;
  createdAt: string;
}

export type AdvanceCreditStatus = 'ACTIVE' | 'EXHAUSTED' | 'REVERSED';

export interface AdvanceCreditRecord {
  id: string; // adv_${paymentId}
  flatId: string;
  sourcePaymentId: string;
  originalAmountPaise: Paise;
  remainingAmountPaise: Paise;
  status: AdvanceCreditStatus;
  createdAt: string;
  updatedAt: string;
}

export interface AdvanceApplicationRecord {
  id: string; // adv_app_${creditId}_${targetId}_${timestamp}
  creditId: string;
  flatId: string;
  targetType: PaymentAllocationTargetType;
  targetId: string;
  amountPaise: Paise;
  createdBy: string;
  createdAt: string;
}

export type ReceiptStatus = 'ACTIVE' | 'CANCELLED';

export interface ReceiptRecord {
  id: string; // receipt_${receiptNumber}
  receiptNumber: string; // REC-YYYY-00001
  paymentId: string;
  flatId: string;
  flatNumber: string;
  blockName?: string;
  payerName: string;
  amountPaise: Paise;
  paymentMode: PaymentMode;
  referenceNumber: string | null;
  paymentDate: string;
  allocationsSummary: Array<{
    targetType: PaymentAllocationTargetType;
    description: string;
    amountPaise: Paise;
  }>;
  status: ReceiptStatus;
  pdfUrl?: string | null;
  createdBy: string;
  createdAt: string;
}
