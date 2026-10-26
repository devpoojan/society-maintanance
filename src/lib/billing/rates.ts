import { adminDb } from '@/lib/firebase/admin';
import { Paise } from '@/lib/formatting/currency';
import { MaintenanceRate } from '@/types/billing';
import { MaintenanceCategory } from '@/types/society';
import { recordAuditLog } from '@/lib/finance/audit';

/**
 * Retrieves the effective maintenance rate for a specific category and billing period (YYYY-MM).
 *
 * Rules:
 * - A rate applies if its effectiveFrom date <= periodStartDate (YYYY-MM-01).
 * - The most recent rate prior to or on the start of the billing period is used.
 * - If no historical rate document is found, falls back to the category's current baseline rate.
 */
export async function getEffectiveRateForCategory(
  categoryId: string,
  billingPeriod: string
): Promise<Paise> {
  const periodStartDate = `${billingPeriod}-01`;

  try {
    const ratesSnap = await adminDb
      .collection('maintenance_rates')
      .where('categoryId', '==', categoryId)
      .where('effectiveFrom', '<=', periodStartDate)
      .orderBy('effectiveFrom', 'desc')
      .limit(1)
      .get();

    if (!ratesSnap.empty) {
      const data = ratesSnap.docs[0].data() as MaintenanceRate;
      return data.amountPaise;
    }
  } catch (err) {
    // If composite index is missing in development or testing, fall back to in-memory filter
    const allRatesSnap = await adminDb
      .collection('maintenance_rates')
      .where('categoryId', '==', categoryId)
      .get();

    const eligible = allRatesSnap.docs
      .map((d) => d.data() as MaintenanceRate)
      .filter((r) => r.effectiveFrom <= periodStartDate)
      .sort((a, b) => b.effectiveFrom.localeCompare(a.effectiveFrom));

    if (eligible.length > 0) {
      return eligible[0].amountPaise;
    }
  }

  // Fallback to category baseline
  const catDoc = await adminDb.collection('maintenance_categories').doc(categoryId).get();
  if (catDoc.exists) {
    const catData = catDoc.data() as MaintenanceCategory;
    return catData.monthlyAmountPaise;
  }

  throw new Error(`Category not found: ${categoryId}`);
}

/**
 * Updates a category's maintenance rate and stores an immutable rate history entry.
 *
 * Existing historical bills are NEVER recalculated.
 */
export async function updateCategoryRate(params: {
  categoryId: string;
  newAmountPaise: Paise;
  effectiveFrom: string; // YYYY-MM-DD
  actorUid: string;
  reason?: string;
}): Promise<MaintenanceRate> {
  const { categoryId, newAmountPaise, effectiveFrom, actorUid, reason } = params;

  if (newAmountPaise < 0) {
    throw new Error('Maintenance rate amount cannot be negative.');
  }

  const catRef = adminDb.collection('maintenance_categories').doc(categoryId);
  const catDoc = await catRef.get();
  if (!catDoc.exists) {
    throw new Error(`Maintenance category "${categoryId}" does not exist.`);
  }

  const catData = catDoc.data() as MaintenanceCategory;
  const previousAmountPaise = catData.monthlyAmountPaise;

  const now = new Date().toISOString();
  const rateId = `rate_${categoryId}_${Date.now()}`;
  const rateRef = adminDb.collection('maintenance_rates').doc(rateId);

  const newRate: MaintenanceRate = {
    id: rateId,
    categoryId,
    amountPaise: newAmountPaise,
    effectiveFrom,
    createdBy: actorUid,
    createdAt: now,
  };

  const batch = adminDb.batch();
  batch.set(rateRef, newRate);
  batch.update(catRef, {
    monthlyAmountPaise: newAmountPaise,
    updatedAt: now,
  });

  await batch.commit();

  await recordAuditLog({
    actorUid,
    actorRole: 'ADMIN',
    action: 'UPDATE_CATEGORY_RATE',
    entityType: 'maintenance_categories',
    entityId: categoryId,
    previousValues: { monthlyAmountPaise: previousAmountPaise },
    newValues: { monthlyAmountPaise: newAmountPaise, effectiveFrom },
    reason: reason || 'Scheduled rate update',
  });

  return newRate;
}

/**
 * Retrieves the complete rate history for a category.
 */
export async function getCategoryRateHistory(categoryId: string): Promise<MaintenanceRate[]> {
  const snap = await adminDb
    .collection('maintenance_rates')
    .where('categoryId', '==', categoryId)
    .get();

  const rates = snap.docs.map((d) => d.data() as MaintenanceRate);
  return rates.sort((a, b) => b.effectiveFrom.localeCompare(a.effectiveFrom));
}
