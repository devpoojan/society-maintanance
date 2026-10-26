import { Paise } from '@/lib/formatting/currency';
import { PenaltyType } from './society';

export type BillStatus = 'UNPAID' | 'PARTIAL' | 'PAID' | 'OVERDUE';

export interface MaintenanceBill {
  id: string; // Deterministic: BILL_${flatId}_${billingPeriod}
  flatId: string;
  flatNumber: string;
  blockName?: string;
  ownerUidSnapshot: string | null;
  ownerNameSnapshot?: string;
  billingPeriod: string; // YYYY-MM or 'OPENING_BALANCE'
  billingMonth?: number; // 1 to 12
  billingYear?: number;
  categoryIdSnapshot: string;
  categoryNameSnapshot?: string;
  baseAmountPaise: Paise;
  penaltyAmountPaise: Paise;
  totalAmountPaise: Paise;
  paidAmountPaise: Paise;
  outstandingAmountPaise: Paise;
  dueDate: string; // YYYY-MM-DD
  status: BillStatus;
  isOpeningDue?: boolean;
  createdAt: string;
  updatedAt: string;
}

export type BillingJobStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED';

export interface BillingJobError {
  flatId: string;
  error: string;
}

export interface BillingJob {
  id: string; // e.g. JOB_BILLING_${billingPeriod}_${timestamp}
  billingPeriod: string; // YYYY-MM
  status: BillingJobStatus;
  totalFlats: number;
  generatedCount: number;
  skippedCount: number;
  errorCount: number;
  errors: BillingJobError[];
  triggeredBy: string; // Admin UID or 'SYSTEM_SCHEDULER'
  createdAt: string;
  completedAt?: string;
}

export interface MaintenanceRate {
  id: string; // e.g. rate_${categoryId}_${timestamp}
  categoryId: string;
  amountPaise: Paise;
  effectiveFrom: string; // YYYY-MM-DD
  createdBy: string;
  createdAt: string;
}

export interface LatePenaltyAssessment {
  id: string; // Deterministic: PENALTY_${billId}_${assessmentPeriod}
  billId: string;
  flatId: string;
  policyVersion: string;
  assessmentPeriod: string; // YYYY-MM
  amountPaise: Paise;
  calculationBasis: PenaltyType;
  rateApplied: number; // e.g. 100 for ₹100 or 2 for 2%
  overdueBalanceAtAssessmentPaise: Paise;
  status: 'ACTIVE' | 'REVERSED';
  createdAt: string;
}

export type SpecialChargeTargetScope = 'ALL' | 'BLOCK' | 'FLAT';
export type SpecialChargeStatus = 'ACTIVE' | 'CANCELLED';

export interface SpecialCharge {
  id: string;
  title: string;
  description: string;
  amountPaise: Paise; // Per flat
  dueDate: string; // YYYY-MM-DD
  targetScope: SpecialChargeTargetScope;
  targetIds: string[]; // Block IDs or Flat IDs
  totalTargetFlats: number;
  totalBilledPaise: Paise;
  status: SpecialChargeStatus;
  createdBy: string;
  createdAt: string;
}

export interface SpecialChargeAssessment {
  id: string; // Deterministic: SCA_${chargeId}_${flatId}
  chargeId: string;
  chargeTitle: string;
  flatId: string;
  flatNumber: string;
  blockName?: string;
  ownerUidSnapshot: string | null;
  amountPaise: Paise;
  paidAmountPaise: Paise;
  outstandingAmountPaise: Paise;
  dueDate: string;
  status: 'UNPAID' | 'PARTIAL' | 'PAID' | 'CANCELLED';
  createdAt: string;
  updatedAt: string;
}

export interface SpecialChargePreviewResult {
  targetScope: SpecialChargeTargetScope;
  totalTargetFlats: number;
  amountPerFlatPaise: Paise;
  totalBilledPaise: Paise;
  affectedFlats: Array<{
    flatId: string;
    flatNumber: string;
    blockName?: string;
    ownerName?: string;
  }>;
}
