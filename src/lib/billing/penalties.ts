import { adminDb } from '@/lib/firebase/admin';
import { SocietyConfig } from '@/types/society';
import { MaintenanceBill, LatePenaltyAssessment } from '@/types/billing';
import { addPaise, toPaise, Paise } from '@/lib/formatting/currency';
import { isBillOverdue, getKolkataDate } from './dates';
import { recordAuditLog } from '@/lib/finance/audit';

export interface AssessPenaltiesParams {
  billingPeriod: string; // YYYY-MM
  actorUid: string;
  forceCurrentDate?: string; // Optional for testing/simulation (YYYY-MM-DD)
}

export interface AssessPenaltiesResult {
  assessedCount: number;
  skippedCount: number;
  totalPenaltyPaise: Paise;
  assessments: LatePenaltyAssessment[];
}

/**
 * Calculates penalty paise for a bill based on policy configuration.
 */
export function calculatePenaltyAmount(
  outstandingPaise: Paise,
  policy: SocietyConfig['latePenalty']
): Paise {
  if (!policy.enabled || policy.value <= 0 || outstandingPaise <= 0) {
    return 0;
  }

  if (policy.type === 'FIXED') {
    return toPaise(policy.value);
  }

  if (policy.type === 'PERCENTAGE') {
    // Standard half-up integer rounding to the nearest paise
    return Math.round((outstandingPaise * policy.value) / 100);
  }

  return 0;
}

/**
 * Assesses late penalties for overdue maintenance bills in the given billing period.
 *
 * Guarantees:
 * - Deterministic Assessment ID: `PENALTY_${billId}_${assessmentPeriod}`
 * - Duplicate Assessment Prevention: Skip if already assessed for this period
 * - Respects grace period in Asia/Kolkata timezone
 * - Updates bill balances and status without mutating payment ledger
 */
export async function assessLatePenalties(
  params: AssessPenaltiesParams
): Promise<AssessPenaltiesResult> {
  const { billingPeriod, actorUid, forceCurrentDate } = params;
  const now = new Date().toISOString();
  const kolkataToday = forceCurrentDate || getKolkataDate().isoDate;

  // 1. Fetch Society Config & Policy
  const configDoc = await adminDb.collection('society_settings').doc('config').get();
  if (!configDoc.exists) {
    throw new Error('Society configuration not found.');
  }

  const config = configDoc.data() as SocietyConfig;
  const policy = config.latePenalty;

  if (!policy || !policy.enabled) {
    return {
      assessedCount: 0,
      skippedCount: 0,
      totalPenaltyPaise: 0,
      assessments: [],
    };
  }

  // 2. Fetch bills for the billing period
  const billsSnap = await adminDb
    .collection('maintenance_bills')
    .where('billingPeriod', '==', billingPeriod)
    .get();

  let assessedCount = 0;
  let skippedCount = 0;
  let totalPenaltyPaise = 0;
  const assessments: LatePenaltyAssessment[] = [];

  const BATCH_SIZE = 400;
  let currentBatch = adminDb.batch();
  let currentBatchOps = 0;

  for (const billDoc of billsSnap.docs) {
    const bill = billDoc.data() as MaintenanceBill;

    // Skip if fully paid or outstanding <= 0
    if (bill.status === 'PAID' || bill.outstandingAmountPaise <= 0) {
      skippedCount++;
      continue;
    }

    // Check if grace period has elapsed
    const overdue = isBillOverdue(bill.dueDate, policy.gracePeriodDays, kolkataToday);
    if (!overdue) {
      skippedCount++;
      continue;
    }

    // Check if penalty was already assessed for this bill and period
    const penaltyId = `PENALTY_${bill.id}_${billingPeriod}`;
    const penaltyRef = adminDb.collection('penalty_assessments').doc(penaltyId);
    const existingPenalty = await penaltyRef.get();
    if (existingPenalty.exists) {
      skippedCount++;
      continue;
    }

    const penaltyPaise = calculatePenaltyAmount(bill.outstandingAmountPaise, policy);
    if (penaltyPaise <= 0) {
      skippedCount++;
      continue;
    }

    const assessment: LatePenaltyAssessment = {
      id: penaltyId,
      billId: bill.id,
      flatId: bill.flatId,
      policyVersion: `${policy.type}_${policy.value}_grace${policy.gracePeriodDays}`,
      assessmentPeriod: billingPeriod,
      amountPaise: penaltyPaise,
      calculationBasis: policy.type,
      rateApplied: policy.value,
      overdueBalanceAtAssessmentPaise: bill.outstandingAmountPaise,
      status: 'ACTIVE',
      createdAt: now,
    };

    // Queue assessment creation
    currentBatch.set(penaltyRef, assessment);
    currentBatchOps++;

    // Update bill
    const updatedPenaltyPaise = addPaise(bill.penaltyAmountPaise, penaltyPaise);
    const updatedTotalPaise = addPaise(bill.totalAmountPaise, penaltyPaise);
    const updatedOutstandingPaise = addPaise(bill.outstandingAmountPaise, penaltyPaise);

    currentBatch.update(billDoc.ref, {
      penaltyAmountPaise: updatedPenaltyPaise,
      totalAmountPaise: updatedTotalPaise,
      outstandingAmountPaise: updatedOutstandingPaise,
      status: bill.status === 'PARTIAL' ? 'PARTIAL' : 'OVERDUE',
      updatedAt: now,
    });
    currentBatchOps++;

    assessedCount++;
    totalPenaltyPaise = addPaise(totalPenaltyPaise, penaltyPaise);
    assessments.push(assessment);

    if (currentBatchOps >= BATCH_SIZE) {
      await currentBatch.commit();
      currentBatch = adminDb.batch();
      currentBatchOps = 0;
    }
  }

  if (currentBatchOps > 0) {
    await currentBatch.commit();
  }

  if (assessedCount > 0) {
    await recordAuditLog({
      actorUid,
      actorRole: actorUid === 'SYSTEM_SCHEDULER' ? 'SYSTEM' : 'ADMIN',
      action: 'ASSESS_LATE_PENALTIES',
      entityType: 'penalty_assessments',
      entityId: `BATCH_${billingPeriod}`,
      newValues: {
        billingPeriod,
        assessedCount,
        totalPenaltyPaise,
      },
    });
  }

  return {
    assessedCount,
    skippedCount,
    totalPenaltyPaise,
    assessments,
  };
}

/**
 * Retrieves penalty assessments for a bill or flat.
 */
export async function getPenaltyAssessments(filters?: {
  billId?: string;
  flatId?: string;
  assessmentPeriod?: string;
}): Promise<LatePenaltyAssessment[]> {
  let query: FirebaseFirestore.Query = adminDb.collection('penalty_assessments');

  if (filters?.billId) {
    query = query.where('billId', '==', filters.billId);
  }
  if (filters?.flatId) {
    query = query.where('flatId', '==', filters.flatId);
  }
  if (filters?.assessmentPeriod) {
    query = query.where('assessmentPeriod', '==', filters.assessmentPeriod);
  }

  const snap = await query.get();
  return snap.docs.map((d) => d.data() as LatePenaltyAssessment);
}
