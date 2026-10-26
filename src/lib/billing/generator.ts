import { adminDb } from '@/lib/firebase/admin';
import { SocietyConfig, FlatRecord } from '@/types/society';
import { MaintenanceBill, BillingJob, BillingJobError, BillStatus } from '@/types/billing';
import { calculateBillingDates, parseBillingPeriod } from './dates';
import { getEffectiveRateForCategory } from './rates';
import { recordAuditLog } from '@/lib/finance/audit';

export interface GenerateBillsParams {
  billingPeriod: string; // YYYY-MM
  triggeredBy: string; // Admin UID or 'SYSTEM_SCHEDULER'
}

/**
 * Generates monthly maintenance bills for all active society flats.
 *
 * Guarantees:
 * - Deterministic Bill IDs: `BILL_${flatId}_${billingPeriod}`
 * - Strict Idempotency: Existing bills are skipped, never overwritten
 * - Category Rate Snapshots: Historical rates are preserved
 * - Job Tracking: Complete audit log and execution record in `billing_jobs`
 */
export async function generateMonthlyBills(params: GenerateBillsParams): Promise<BillingJob> {
  const { billingPeriod, triggeredBy } = params;
  const { year, month } = parseBillingPeriod(billingPeriod);
  const now = new Date().toISOString();
  const jobId = `JOB_BILLING_${billingPeriod}_${Date.now()}`;

  // 1. Fetch Society Config
  const configDoc = await adminDb.collection('society_settings').doc('config').get();
  if (!configDoc.exists) {
    throw new Error('Society configuration not found. Please complete initial setup first.');
  }

  const config = configDoc.data() as SocietyConfig;
  if (!config.isSetupCompleted) {
    throw new Error('Society setup is not completed.');
  }

  // 2. Calculate Billing & Due Dates
  const { dueDate } = calculateBillingDates(
    billingPeriod,
    config.billingDay || 1,
    config.dueDay || 10
  );

  // 3. Initialize Billing Job
  const jobRef = adminDb.collection('billing_jobs').doc(jobId);
  const initialJob: BillingJob = {
    id: jobId,
    billingPeriod,
    status: 'IN_PROGRESS',
    totalFlats: 0,
    generatedCount: 0,
    skippedCount: 0,
    errorCount: 0,
    errors: [],
    triggeredBy,
    createdAt: now,
  };
  await jobRef.set(initialJob);

  try {
    // 4. Fetch all active flats
    const flatsSnap = await adminDb
      .collection('flats')
      .where('status', '==', 'ACTIVE')
      .get();

    const activeFlats = flatsSnap.docs.map((doc) => doc.data() as FlatRecord);
    initialJob.totalFlats = activeFlats.length;

    let generatedCount = 0;
    let skippedCount = 0;
    const errors: BillingJobError[] = [];

    // Cache rate lookups per categoryId for this billing period
    const rateCache = new Map<string, number>();

    // Prepare batches of up to 400 operations
    const BATCH_SIZE = 400;
    let currentBatch = adminDb.batch();
    let currentBatchOps = 0;

    for (const flat of activeFlats) {
      const billId = `BILL_${flat.id}_${billingPeriod}`;
      const billRef = adminDb.collection('maintenance_bills').doc(billId);

      try {
        const billDoc = await billRef.get();
        if (billDoc.exists) {
          // Bill already exists - skip for idempotency
          skippedCount++;
          continue;
        }

        // Get effective rate
        let ratePaise: number;
        if (rateCache.has(flat.categoryId)) {
          ratePaise = rateCache.get(flat.categoryId)!;
        } else {
          ratePaise = await getEffectiveRateForCategory(flat.categoryId, billingPeriod);
          rateCache.set(flat.categoryId, ratePaise);
        }

        const bill: MaintenanceBill = {
          id: billId,
          flatId: flat.id,
          flatNumber: flat.flatNumber,
          blockName: flat.blockName,
          ownerUidSnapshot: flat.currentOwnerUid,
          ownerNameSnapshot: flat.ownerName,
          billingPeriod,
          billingMonth: month,
          billingYear: year,
          categoryIdSnapshot: flat.categoryId,
          categoryNameSnapshot: flat.categoryName,
          baseAmountPaise: ratePaise,
          penaltyAmountPaise: 0,
          totalAmountPaise: ratePaise,
          paidAmountPaise: 0,
          outstandingAmountPaise: ratePaise,
          dueDate,
          status: 'UNPAID',
          createdAt: now,
          updatedAt: now,
        };

        currentBatch.set(billRef, bill);
        currentBatchOps++;
        generatedCount++;

        if (currentBatchOps >= BATCH_SIZE) {
          await currentBatch.commit();
          currentBatch = adminDb.batch();
          currentBatchOps = 0;
        }
      } catch (err: any) {
        errors.push({
          flatId: flat.id,
          error: err?.message || 'Unknown billing error',
        });
      }
    }

    // Commit any remaining operations in the batch
    if (currentBatchOps > 0) {
      await currentBatch.commit();
    }

    const completedAt = new Date().toISOString();
    const finalJob: BillingJob = {
      ...initialJob,
      status: errors.length > 0 && generatedCount === 0 ? 'FAILED' : 'COMPLETED',
      generatedCount,
      skippedCount,
      errorCount: errors.length,
      errors,
      completedAt,
    };

    await jobRef.set(finalJob);

    // Record audit log
    await recordAuditLog({
      actorUid: triggeredBy,
      actorRole: triggeredBy === 'SYSTEM_SCHEDULER' ? 'SYSTEM' : 'ADMIN',
      action: 'GENERATE_MONTHLY_BILLS',
      entityType: 'billing_jobs',
      entityId: jobId,
      newValues: {
        billingPeriod,
        totalFlats: activeFlats.length,
        generatedCount,
        skippedCount,
        errorCount: errors.length,
      },
    });

    return finalJob;
  } catch (err: any) {
    const failedJob: BillingJob = {
      ...initialJob,
      status: 'FAILED',
      errorCount: 1,
      errors: [{ flatId: 'ALL', error: err?.message || 'Fatal generation error' }],
      completedAt: new Date().toISOString(),
    };
    await jobRef.set(failedJob);
    throw err;
  }
}

/**
 * Retrieves maintenance bills with optional filters.
 */
export async function getMaintenanceBills(filters?: {
  flatId?: string;
  billingPeriod?: string;
  status?: BillStatus;
  limit?: number;
}): Promise<MaintenanceBill[]> {
  let query: FirebaseFirestore.Query = adminDb.collection('maintenance_bills');

  if (filters?.flatId) {
    query = query.where('flatId', '==', filters.flatId);
  }
  if (filters?.billingPeriod) {
    query = query.where('billingPeriod', '==', filters.billingPeriod);
  }
  if (filters?.status) {
    query = query.where('status', '==', filters.status);
  }

  const snap = await query.limit(filters?.limit || 200).get();
  return snap.docs.map((d) => d.data() as MaintenanceBill);
}

/**
 * Retrieves past billing jobs.
 */
export async function getBillingJobs(limit: number = 20): Promise<BillingJob[]> {
  const snap = await adminDb
    .collection('billing_jobs')
    .orderBy('createdAt', 'desc')
    .limit(limit)
    .get();

  return snap.docs.map((d) => d.data() as BillingJob);
}
