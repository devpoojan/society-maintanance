import { adminDb } from '@/lib/firebase/admin';
import {
  SpecialCharge,
  SpecialChargeAssessment,
  SpecialChargeTargetScope,
  SpecialChargePreviewResult,
} from '@/types/billing';
import { FlatRecord } from '@/types/society';
import { Paise, multiplyPaise } from '@/lib/formatting/currency';
import { recordAuditLog } from '@/lib/finance/audit';

export interface CreateSpecialChargeParams {
  title: string;
  description: string;
  amountPaise: Paise; // Per flat
  dueDate: string; // YYYY-MM-DD
  targetScope: SpecialChargeTargetScope;
  targetIds?: string[]; // Block IDs (if BLOCK) or Flat IDs (if FLAT)
  actorUid: string;
}

/**
 * Resolves active target flats based on target scope and IDs.
 */
export async function resolveTargetFlats(
  scope: SpecialChargeTargetScope,
  targetIds?: string[]
): Promise<FlatRecord[]> {
  const flatsSnap = await adminDb
    .collection('flats')
    .where('status', '==', 'ACTIVE')
    .get();

  const allActiveFlats = flatsSnap.docs.map((d) => d.data() as FlatRecord);

  if (scope === 'ALL') {
    return allActiveFlats;
  }

  if (scope === 'BLOCK') {
    const blockIdSet = new Set(targetIds || []);
    return allActiveFlats.filter((f) => f.blockId && blockIdSet.has(f.blockId));
  }

  if (scope === 'FLAT') {
    const flatIdSet = new Set(targetIds || []);
    return allActiveFlats.filter((f) => flatIdSet.has(f.id));
  }

  return [];
}

/**
 * Previews the impact of a proposed special charge before confirming creation.
 */
export async function previewSpecialCharge(params: {
  amountPaise: Paise;
  targetScope: SpecialChargeTargetScope;
  targetIds?: string[];
}): Promise<SpecialChargePreviewResult> {
  const targetFlats = await resolveTargetFlats(params.targetScope, params.targetIds);
  const totalTargetFlats = targetFlats.length;
  const totalBilledPaise = multiplyPaise(params.amountPaise, totalTargetFlats);

  return {
    targetScope: params.targetScope,
    totalTargetFlats,
    amountPerFlatPaise: params.amountPaise,
    totalBilledPaise,
    affectedFlats: targetFlats.map((f) => ({
      flatId: f.id,
      flatNumber: f.flatNumber,
      blockName: f.blockName,
      ownerName: f.ownerName,
    })),
  };
}

/**
 * Creates a special charge and generates individual assessments for each targeted flat.
 */
export async function createSpecialCharge(
  params: CreateSpecialChargeParams
): Promise<{ charge: SpecialCharge; assessmentsCount: number }> {
  const { title, description, amountPaise, dueDate, targetScope, targetIds = [], actorUid } = params;

  if (!title?.trim()) {
    throw new Error('Special charge title is required.');
  }
  if (amountPaise <= 0) {
    throw new Error('Special charge amount must be greater than zero.');
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) {
    throw new Error('Invalid due date format. Expected YYYY-MM-DD.');
  }

  const targetFlats = await resolveTargetFlats(targetScope, targetIds);
  if (targetFlats.length === 0) {
    throw new Error('No eligible active flats found for the selected targeting criteria.');
  }

  const now = new Date().toISOString();
  const chargeId = `charge_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
  const totalBilledPaise = multiplyPaise(amountPaise, targetFlats.length);

  const chargeRecord: SpecialCharge = {
    id: chargeId,
    title: title.trim(),
    description: description?.trim() || '',
    amountPaise,
    dueDate,
    targetScope,
    targetIds,
    totalTargetFlats: targetFlats.length,
    totalBilledPaise,
    status: 'ACTIVE',
    createdBy: actorUid,
    createdAt: now,
  };

  const chargeRef = adminDb.collection('special_charges').doc(chargeId);

  // Write in batches
  const BATCH_SIZE = 400;
  let currentBatch = adminDb.batch();
  let currentBatchOps = 0;

  // Add charge record to first batch
  currentBatch.set(chargeRef, chargeRecord);
  currentBatchOps++;

  for (const flat of targetFlats) {
    const assessmentId = `SCA_${chargeId}_${flat.id}`;
    const assessmentRef = adminDb.collection('special_charge_assessments').doc(assessmentId);

    const assessment: SpecialChargeAssessment = {
      id: assessmentId,
      chargeId,
      chargeTitle: title.trim(),
      flatId: flat.id,
      flatNumber: flat.flatNumber,
      blockName: flat.blockName,
      ownerUidSnapshot: flat.currentOwnerUid,
      amountPaise,
      paidAmountPaise: 0,
      outstandingAmountPaise: amountPaise,
      dueDate,
      status: 'UNPAID',
      createdAt: now,
      updatedAt: now,
    };

    currentBatch.set(assessmentRef, assessment);
    currentBatchOps++;

    if (currentBatchOps >= BATCH_SIZE) {
      await currentBatch.commit();
      currentBatch = adminDb.batch();
      currentBatchOps = 0;
    }
  }

  if (currentBatchOps > 0) {
    await currentBatch.commit();
  }

  // Audit log
  await recordAuditLog({
    actorUid,
    actorRole: 'ADMIN',
    action: 'CREATE_SPECIAL_CHARGE',
    entityType: 'special_charges',
    entityId: chargeId,
    newValues: {
      title,
      amountPaise,
      totalTargetFlats: targetFlats.length,
      totalBilledPaise,
      targetScope,
    },
  });

  return { charge: chargeRecord, assessmentsCount: targetFlats.length };
}

/**
 * Cancels a special charge and its unpaid assessments.
 * Fails if any payments have already been collected against it.
 */
export async function cancelSpecialCharge(params: {
  chargeId: string;
  actorUid: string;
  reason?: string;
}): Promise<void> {
  const { chargeId, actorUid, reason } = params;
  const chargeRef = adminDb.collection('special_charges').doc(chargeId);
  const chargeDoc = await chargeRef.get();

  if (!chargeDoc.exists) {
    throw new Error(`Special charge "${chargeId}" not found.`);
  }

  const charge = chargeDoc.data() as SpecialCharge;
  if (charge.status === 'CANCELLED') {
    throw new Error('This special charge is already cancelled.');
  }

  // Check if any assessment has payments recorded
  const assessmentsSnap = await adminDb
    .collection('special_charge_assessments')
    .where('chargeId', '==', chargeId)
    .get();

  const hasPayments = assessmentsSnap.docs.some((doc) => {
    const data = doc.data() as SpecialChargeAssessment;
    return data.paidAmountPaise > 0;
  });

  if (hasPayments) {
    throw new Error(
      'Cannot cancel this special charge because payments have already been recorded against one or more flat assessments.'
    );
  }

  const now = new Date().toISOString();
  const BATCH_SIZE = 400;
  let currentBatch = adminDb.batch();
  let currentBatchOps = 0;

  // Mark charge cancelled
  currentBatch.update(chargeRef, { status: 'CANCELLED', updatedAt: now });
  currentBatchOps++;

  // Mark all assessments cancelled
  for (const doc of assessmentsSnap.docs) {
    currentBatch.update(doc.ref, { status: 'CANCELLED', updatedAt: now });
    currentBatchOps++;

    if (currentBatchOps >= BATCH_SIZE) {
      await currentBatch.commit();
      currentBatch = adminDb.batch();
      currentBatchOps = 0;
    }
  }

  if (currentBatchOps > 0) {
    await currentBatch.commit();
  }

  await recordAuditLog({
    actorUid,
    actorRole: 'ADMIN',
    action: 'CANCEL_SPECIAL_CHARGE',
    entityType: 'special_charges',
    entityId: chargeId,
    previousValues: { status: 'ACTIVE' },
    newValues: { status: 'CANCELLED' },
    reason: reason || 'Cancelled by Admin',
  });
}

/**
 * Retrieves special charges with optional filters.
 */
export async function getSpecialCharges(status?: 'ACTIVE' | 'CANCELLED'): Promise<SpecialCharge[]> {
  let query: FirebaseFirestore.Query = adminDb.collection('special_charges');
  if (status) {
    query = query.where('status', '==', status);
  }
  const snap = await query.orderBy('createdAt', 'desc').get();
  return snap.docs.map((d) => d.data() as SpecialCharge);
}

/**
 * Retrieves assessments for a specific flat.
 */
export async function getSpecialChargeAssessmentsByFlat(
  flatId: string
): Promise<SpecialChargeAssessment[]> {
  const snap = await adminDb
    .collection('special_charge_assessments')
    .where('flatId', '==', flatId)
    .get();

  return snap.docs.map((d) => d.data() as SpecialChargeAssessment);
}
