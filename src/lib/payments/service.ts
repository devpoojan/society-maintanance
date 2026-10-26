import { adminDb } from '@/lib/firebase/admin';
import {
  PaymentRecord,
  PaymentAllocationRecord,
  PaymentAllocationItem,
  AdvanceCreditRecord,
  AdvanceApplicationRecord,
  ReceiptRecord,
  PaymentMode,
} from '@/types/payment';
import { FlatRecord } from '@/types/society';
import { MaintenanceBill, SpecialChargeAssessment } from '@/types/billing';
import { addPaise, subtractPaise, Paise } from '@/lib/formatting/currency';
import { postLedgerEntryInTransaction, postReversalEntryInTransaction } from '@/lib/finance/ledger';
import { checkIdempotencyInTransaction, recordIdempotencyInTransaction } from '@/lib/finance/idempotency';
import { recordAuditLogInTransaction } from '@/lib/finance/audit';
import { generateReceiptNumberInTransaction } from './receipts';

export interface PostPaymentParams {
  flatId: string;
  amountPaise: Paise; // Total cash collected
  paymentDate: string; // YYYY-MM-DD
  paymentMode: PaymentMode;
  referenceNumber?: string | null;
  notes?: string;
  allocations: PaymentAllocationItem[];
  idempotencyKey: string;
  actorUid: string;
}

/**
 * Authoritatively posts a member maintenance payment inside a Firestore transaction.
 *
 * Guarantees:
 * - Idempotency: Prevents duplicate submissions with the same key
 * - Allocation validation: Never exceeds target's actual outstanding dues
 * - Advance tracking: Excess amounts cleanly routed to advance_credits
 * - Sequential receipt: Atomic, un-colliding yearly receipt numbers
 * - Immutable ledger: Exact cash inflow registered in financial_ledger
 */
export async function postPayment(
  params: PostPaymentParams
): Promise<{ payment: PaymentRecord; receipt: ReceiptRecord }> {
  const {
    flatId,
    amountPaise,
    paymentDate,
    paymentMode,
    referenceNumber = null,
    notes,
    allocations,
    idempotencyKey,
    actorUid,
  } = params;

  if (amountPaise <= 0) {
    throw new Error('Payment amount must be greater than zero.');
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(paymentDate)) {
    throw new Error('Invalid paymentDate format. Expected YYYY-MM-DD.');
  }

  const paymentId = `payment_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
  const now = new Date().toISOString();
  const year = parseInt(paymentDate.substring(0, 4), 10);

  return await adminDb.runTransaction(async (transaction) => {
    // 1. Idempotency Check
    const cachedResponse = await checkIdempotencyInTransaction(transaction, idempotencyKey);
    if (cachedResponse) {
      return cachedResponse;
    }

    // 2. Read Flat Info
    const flatRef = adminDb.collection('flats').doc(flatId);
    const flatDoc = await transaction.get(flatRef);
    if (!flatDoc.exists) {
      throw new Error(`Flat "${flatId}" not found.`);
    }
    const flat = flatDoc.data() as FlatRecord;

    // 3. Validate Allocations
    let totalAllocatedPaise = 0;
    const allocationSummaries: Array<{
      targetType: PaymentAllocationItem['targetType'];
      description: string;
      amountPaise: Paise;
    }> = [];

    // Read and validate all targets before mutations
    for (const item of allocations) {
      if (item.amountPaise <= 0) {
        throw new Error('Allocation amount must be greater than zero.');
      }
      totalAllocatedPaise = addPaise(totalAllocatedPaise, item.amountPaise);

      if (item.targetType === 'MAINTENANCE' || item.targetType === 'OPENING_DUE') {
        const billRef = adminDb.collection('maintenance_bills').doc(item.targetId);
        const billDoc = await transaction.get(billRef);
        if (!billDoc.exists) {
          throw new Error(`Maintenance bill "${item.targetId}" not found.`);
        }
        const bill = billDoc.data() as MaintenanceBill;
        if (bill.flatId !== flatId) {
          throw new Error(`Bill "${item.targetId}" does not belong to flat "${flatId}".`);
        }
        if (item.amountPaise > bill.outstandingAmountPaise) {
          throw new Error(
            `Allocated amount (${item.amountPaise}p) exceeds bill "${item.targetId}" outstanding balance (${bill.outstandingAmountPaise}p).`
          );
        }

        const newPaidPaise = addPaise(bill.paidAmountPaise, item.amountPaise);
        const newOutstandingPaise = subtractPaise(bill.outstandingAmountPaise, item.amountPaise);
        const newStatus = newOutstandingPaise === 0 ? 'PAID' : 'PARTIAL';

        transaction.update(billRef, {
          paidAmountPaise: newPaidPaise,
          outstandingAmountPaise: newOutstandingPaise,
          status: newStatus,
          updatedAt: now,
        });

        allocationSummaries.push({
          targetType: item.targetType,
          description: `Maintenance Bill (${bill.billingPeriod})`,
          amountPaise: item.amountPaise,
        });
      } else if (item.targetType === 'SPECIAL_CHARGE') {
        const assessmentRef = adminDb.collection('special_charge_assessments').doc(item.targetId);
        const assessmentDoc = await transaction.get(assessmentRef);
        if (!assessmentDoc.exists) {
          throw new Error(`Special charge assessment "${item.targetId}" not found.`);
        }
        const assessment = assessmentDoc.data() as SpecialChargeAssessment;
        if (assessment.flatId !== flatId) {
          throw new Error(`Special charge "${item.targetId}" does not belong to flat "${flatId}".`);
        }
        if (item.amountPaise > assessment.outstandingAmountPaise) {
          throw new Error(
            `Allocated amount (${item.amountPaise}p) exceeds special charge "${item.targetId}" outstanding balance (${assessment.outstandingAmountPaise}p).`
          );
        }

        const newPaidPaise = addPaise(assessment.paidAmountPaise, item.amountPaise);
        const newOutstandingPaise = subtractPaise(
          assessment.outstandingAmountPaise,
          item.amountPaise
        );
        const newStatus = newOutstandingPaise === 0 ? 'PAID' : 'PARTIAL';

        transaction.update(assessmentRef, {
          paidAmountPaise: newPaidPaise,
          outstandingAmountPaise: newOutstandingPaise,
          status: newStatus,
          updatedAt: now,
        });

        allocationSummaries.push({
          targetType: item.targetType,
          description: `Special Charge: ${assessment.chargeTitle}`,
          amountPaise: item.amountPaise,
        });
      }

      // Record allocation record
      const allocId = `alloc_${paymentId}_${item.targetId}`;
      const allocRef = adminDb.collection('payment_allocations').doc(allocId);
      const allocRecord: PaymentAllocationRecord = {
        id: allocId,
        paymentId,
        flatId,
        targetType: item.targetType,
        targetId: item.targetId,
        amountPaise: item.amountPaise,
        createdAt: now,
      };
      transaction.set(allocRef, allocRecord);
    }

    if (totalAllocatedPaise > amountPaise) {
      throw new Error(
        `Total allocated amounts (${totalAllocatedPaise}p) cannot exceed payment amount (${amountPaise}p).`
      );
    }

    // 4. Excess as Advance Credit
    const advancePaise = subtractPaise(amountPaise, totalAllocatedPaise);
    if (advancePaise > 0) {
      const creditId = `adv_${paymentId}`;
      const creditRef = adminDb.collection('advance_credits').doc(creditId);
      const creditRecord: AdvanceCreditRecord = {
        id: creditId,
        flatId,
        sourcePaymentId: paymentId,
        originalAmountPaise: advancePaise,
        remainingAmountPaise: advancePaise,
        status: 'ACTIVE',
        createdAt: now,
        updatedAt: now,
      };
      transaction.set(creditRef, creditRecord);

      allocationSummaries.push({
        targetType: 'MAINTENANCE',
        description: 'Advance Maintenance Credit',
        amountPaise: advancePaise,
      });
    }

    // 5. Generate Atomic Sequential Receipt Number
    const receiptNumber = await generateReceiptNumberInTransaction(transaction, year);

    // 6. Create Receipt Record
    const receiptId = `receipt_${receiptNumber}`;
    const receiptRef = adminDb.collection('receipts').doc(receiptId);
    const receiptRecord: ReceiptRecord = {
      id: receiptId,
      receiptNumber,
      paymentId,
      flatId,
      flatNumber: flat.flatNumber,
      blockName: flat.blockName,
      payerName: flat.ownerName || 'Resident',
      amountPaise,
      paymentMode,
      referenceNumber,
      paymentDate,
      allocationsSummary: allocationSummaries,
      status: 'ACTIVE',
      createdBy: actorUid,
      createdAt: now,
    };
    transaction.set(receiptRef, receiptRecord);

    // 7. Post Immutable Financial Ledger Entry (Receipt)
    await postLedgerEntryInTransaction(transaction, {
      transactionGroupId: `TX_PAYMENT_${paymentId}`,
      sourceType: 'MAINTENANCE_PAYMENT',
      sourceId: paymentId,
      entryType: 'RECEIPT',
      amountPaise,
      signedAmountPaise: amountPaise, // Cash inflow
      effectiveDate: paymentDate,
      actorUid,
      notes: `Payment for flat ${flat.flatNumber} (${receiptNumber})`,
    });

    // 8. Create Payment Record
    const paymentRef = adminDb.collection('payments').doc(paymentId);
    const paymentRecord: PaymentRecord = {
      id: paymentId,
      flatId,
      flatNumber: flat.flatNumber,
      blockName: flat.blockName,
      memberUid: flat.currentOwnerUid,
      payerName: flat.ownerName || 'Resident',
      amountPaise,
      allocatedPaise: totalAllocatedPaise,
      advancePaise,
      paymentDate,
      paymentMode,
      referenceNumber,
      notes,
      receiptNumber,
      status: 'POSTED',
      idempotencyKey,
      createdBy: actorUid,
      createdAt: now,
      updatedAt: now,
    };
    transaction.set(paymentRef, paymentRecord);

    // 9. Save Idempotency and Audit
    const result = { payment: paymentRecord, receipt: receiptRecord };
    recordIdempotencyInTransaction(
      transaction,
      idempotencyKey,
      'POST_PAYMENT',
      result,
      actorUid
    );

    recordAuditLogInTransaction(transaction, {
      actorUid,
      actorRole: 'ADMIN',
      action: 'POST_PAYMENT',
      entityType: 'payments',
      entityId: paymentId,
      newValues: {
        flatId,
        amountPaise,
        receiptNumber,
        allocatedPaise: totalAllocatedPaise,
        advancePaise,
      },
      relatedTransactionId: paymentId,
    });

    return result;
  });
}

/**
 * Applies an existing advance credit to unpaid maintenance bills or special charges.
 *
 * Rules:
 * - Does NOT affect cash balance or create duplicate cash receipts
 * - Deducts from the credit's remaining balance
 * - Updates target bill outstanding dues and payment status
 */
export async function applyAdvanceCredit(params: {
  creditId: string;
  allocations: PaymentAllocationItem[];
  actorUid: string;
}): Promise<AdvanceCreditRecord> {
  const { creditId, allocations, actorUid } = params;
  const now = new Date().toISOString();

  return await adminDb.runTransaction(async (transaction) => {
    const creditRef = adminDb.collection('advance_credits').doc(creditId);
    const creditDoc = await transaction.get(creditRef);
    if (!creditDoc.exists) {
      throw new Error(`Advance credit "${creditId}" not found.`);
    }

    const credit = creditDoc.data() as AdvanceCreditRecord;
    if (credit.status !== 'ACTIVE' || credit.remainingAmountPaise <= 0) {
      throw new Error('This advance credit is exhausted or inactive.');
    }

    let totalAppliedPaise = 0;

    for (const item of allocations) {
      if (item.amountPaise <= 0) {
        throw new Error('Allocation amount must be greater than zero.');
      }
      totalAppliedPaise = addPaise(totalAppliedPaise, item.amountPaise);

      if (item.targetType === 'MAINTENANCE' || item.targetType === 'OPENING_DUE') {
        const billRef = adminDb.collection('maintenance_bills').doc(item.targetId);
        const billDoc = await transaction.get(billRef);
        if (!billDoc.exists) {
          throw new Error(`Bill "${item.targetId}" not found.`);
        }
        const bill = billDoc.data() as MaintenanceBill;
        if (bill.flatId !== credit.flatId) {
          throw new Error('Target bill does not belong to the advance credit owner.');
        }
        if (item.amountPaise > bill.outstandingAmountPaise) {
          throw new Error(
            `Applied amount (${item.amountPaise}p) exceeds bill "${item.targetId}" outstanding balance (${bill.outstandingAmountPaise}p).`
          );
        }

        const newPaidPaise = addPaise(bill.paidAmountPaise, item.amountPaise);
        const newOutstandingPaise = subtractPaise(bill.outstandingAmountPaise, item.amountPaise);
        const newStatus = newOutstandingPaise === 0 ? 'PAID' : 'PARTIAL';

        transaction.update(billRef, {
          paidAmountPaise: newPaidPaise,
          outstandingAmountPaise: newOutstandingPaise,
          status: newStatus,
          updatedAt: now,
        });
      } else if (item.targetType === 'SPECIAL_CHARGE') {
        const assessmentRef = adminDb.collection('special_charge_assessments').doc(item.targetId);
        const assessmentDoc = await transaction.get(assessmentRef);
        if (!assessmentDoc.exists) {
          throw new Error(`Special charge assessment "${item.targetId}" not found.`);
        }
        const assessment = assessmentDoc.data() as SpecialChargeAssessment;
        if (assessment.flatId !== credit.flatId) {
          throw new Error('Target special charge does not belong to the advance credit owner.');
        }
        if (item.amountPaise > assessment.outstandingAmountPaise) {
          throw new Error(
            `Applied amount (${item.amountPaise}p) exceeds assessment "${item.targetId}" outstanding balance (${assessment.outstandingAmountPaise}p).`
          );
        }

        const newPaidPaise = addPaise(assessment.paidAmountPaise, item.amountPaise);
        const newOutstandingPaise = subtractPaise(
          assessment.outstandingAmountPaise,
          item.amountPaise
        );
        const newStatus = newOutstandingPaise === 0 ? 'PAID' : 'PARTIAL';

        transaction.update(assessmentRef, {
          paidAmountPaise: newPaidPaise,
          outstandingAmountPaise: newOutstandingPaise,
          status: newStatus,
          updatedAt: now,
        });
      }

      // Record advance application
      const appId = `adv_app_${creditId}_${item.targetId}_${Date.now()}`;
      const appRef = adminDb.collection('advance_applications').doc(appId);
      const appRecord: AdvanceApplicationRecord = {
        id: appId,
        creditId,
        flatId: credit.flatId,
        targetType: item.targetType,
        targetId: item.targetId,
        amountPaise: item.amountPaise,
        createdBy: actorUid,
        createdAt: now,
      };
      transaction.set(appRef, appRecord);
    }

    if (totalAppliedPaise > credit.remainingAmountPaise) {
      throw new Error(
        `Total applied amount (${totalAppliedPaise}p) exceeds available advance credit (${credit.remainingAmountPaise}p).`
      );
    }

    const updatedRemainingPaise = subtractPaise(credit.remainingAmountPaise, totalAppliedPaise);
    const updatedStatus = updatedRemainingPaise === 0 ? 'EXHAUSTED' : 'ACTIVE';

    const updatedCredit: AdvanceCreditRecord = {
      ...credit,
      remainingAmountPaise: updatedRemainingPaise,
      status: updatedStatus,
      updatedAt: now,
    };

    transaction.update(creditRef, {
      remainingAmountPaise: updatedRemainingPaise,
      status: updatedStatus,
      updatedAt: now,
    });

    recordAuditLogInTransaction(transaction, {
      actorUid,
      actorRole: 'ADMIN',
      action: 'APPLY_ADVANCE_CREDIT',
      entityType: 'advance_credits',
      entityId: creditId,
      newValues: {
        appliedPaise: totalAppliedPaise,
        remainingAmountPaise: updatedRemainingPaise,
        status: updatedStatus,
      },
    });

    return updatedCredit;
  });
}

/**
 * Reverses a posted payment, restoring target bill balances, cancelling receipts,
 * and posting a compensating reversal ledger entry.
 */
export async function reversePayment(params: {
  paymentId: string;
  reversalReason: string;
  actorUid: string;
}): Promise<PaymentRecord> {
  const { paymentId, reversalReason, actorUid } = params;
  const now = new Date().toISOString();

  if (!reversalReason?.trim()) {
    throw new Error('Reversal reason is required.');
  }

  return await adminDb.runTransaction(async (transaction) => {
    // 1. Read payment record
    const paymentRef = adminDb.collection('payments').doc(paymentId);
    const paymentDoc = await transaction.get(paymentRef);
    if (!paymentDoc.exists) {
      throw new Error(`Payment "${paymentId}" not found.`);
    }

    const payment = paymentDoc.data() as PaymentRecord;
    if (payment.status === 'REVERSED') {
      throw new Error('This payment has already been reversed.');
    }

    // 2. Check if advance credit was generated and if any was consumed
    if (payment.advancePaise > 0) {
      const creditRef = adminDb.collection('advance_credits').doc(`adv_${paymentId}`);
      const creditDoc = await transaction.get(creditRef);
      if (creditDoc.exists) {
        const credit = creditDoc.data() as AdvanceCreditRecord;
        if (credit.remainingAmountPaise < credit.originalAmountPaise) {
          throw new Error(
            'Cannot reverse payment because the associated advance credit has already been partially or fully applied to other bills.'
          );
        }
        // Invalidate the unused credit
        transaction.update(creditRef, { status: 'REVERSED', updatedAt: now });
      }
    }

    // 3. Query allocations and restore target balances
    const allocsSnap = await adminDb
      .collection('payment_allocations')
      .where('paymentId', '==', paymentId)
      .get();

    for (const allocDoc of allocsSnap.docs) {
      const alloc = allocDoc.data() as PaymentAllocationRecord;

      if (alloc.targetType === 'MAINTENANCE' || alloc.targetType === 'OPENING_DUE') {
        const billRef = adminDb.collection('maintenance_bills').doc(alloc.targetId);
        const billDoc = await transaction.get(billRef);
        if (billDoc.exists) {
          const bill = billDoc.data() as MaintenanceBill;
          const restoredPaidPaise = Math.max(0, subtractPaise(bill.paidAmountPaise, alloc.amountPaise));
          const restoredOutstandingPaise = addPaise(bill.outstandingAmountPaise, alloc.amountPaise);
          const restoredStatus = restoredPaidPaise === 0 ? 'UNPAID' : 'PARTIAL';

          transaction.update(billRef, {
            paidAmountPaise: restoredPaidPaise,
            outstandingAmountPaise: restoredOutstandingPaise,
            status: restoredStatus,
            updatedAt: now,
          });
        }
      } else if (alloc.targetType === 'SPECIAL_CHARGE') {
        const assessmentRef = adminDb.collection('special_charge_assessments').doc(alloc.targetId);
        const assessmentDoc = await transaction.get(assessmentRef);
        if (assessmentDoc.exists) {
          const assessment = assessmentDoc.data() as SpecialChargeAssessment;
          const restoredPaidPaise = Math.max(
            0,
            subtractPaise(assessment.paidAmountPaise, alloc.amountPaise)
          );
          const restoredOutstandingPaise = addPaise(
            assessment.outstandingAmountPaise,
            alloc.amountPaise
          );
          const restoredStatus = restoredPaidPaise === 0 ? 'UNPAID' : 'PARTIAL';

          transaction.update(assessmentRef, {
            paidAmountPaise: restoredPaidPaise,
            outstandingAmountPaise: restoredOutstandingPaise,
            status: restoredStatus,
            updatedAt: now,
          });
        }
      }
    }

    // 4. Cancel Receipt
    const receiptRef = adminDb.collection('receipts').doc(`receipt_${payment.receiptNumber}`);
    const receiptDoc = await transaction.get(receiptRef);
    if (receiptDoc.exists) {
      transaction.update(receiptRef, { status: 'CANCELLED' });
    }

    // 5. Find and Post Reversal Ledger Entry
    const ledgerSnap = await adminDb
      .collection('financial_ledger')
      .where('sourceId', '==', paymentId)
      .where('entryType', '==', 'RECEIPT')
      .limit(1)
      .get();

    if (!ledgerSnap.empty) {
      const originalEntryId = ledgerSnap.docs[0].id;
      await postReversalEntryInTransaction(
        transaction,
        originalEntryId,
        actorUid,
        `Reversal of payment ${payment.receiptNumber}: ${reversalReason}`
      );
    }

    // 6. Update Payment status
    const updatedPayment: PaymentRecord = {
      ...payment,
      status: 'REVERSED',
      reversalReason,
      reversedAt: now,
      reversedBy: actorUid,
      updatedAt: now,
    };
    transaction.update(paymentRef, {
      status: 'REVERSED',
      reversalReason,
      reversedAt: now,
      reversedBy: actorUid,
      updatedAt: now,
    });

    recordAuditLogInTransaction(transaction, {
      actorUid,
      actorRole: 'ADMIN',
      action: 'REVERSE_PAYMENT',
      entityType: 'payments',
      entityId: paymentId,
      reason: reversalReason,
      previousValues: { status: 'POSTED' },
      newValues: { status: 'REVERSED' },
      relatedTransactionId: paymentId,
    });

    return updatedPayment;
  });
}

/**
 * Retrieves payment records with optional filters.
 */
export async function getPayments(filters?: {
  flatId?: string;
  status?: 'POSTED' | 'REVERSED';
  limit?: number;
}): Promise<PaymentRecord[]> {
  let query: FirebaseFirestore.Query = adminDb.collection('payments');

  if (filters?.flatId) {
    query = query.where('flatId', '==', filters.flatId);
  }
  if (filters?.status) {
    query = query.where('status', '==', filters.status);
  }

  const snap = await query.orderBy('createdAt', 'desc').limit(filters?.limit || 100).get();
  return snap.docs.map((d) => d.data() as PaymentRecord);
}

/**
 * Retrieves active advance credits for a flat.
 */
export async function getActiveAdvanceCredits(flatId: string): Promise<AdvanceCreditRecord[]> {
  const snap = await adminDb
    .collection('advance_credits')
    .where('flatId', '==', flatId)
    .where('status', '==', 'ACTIVE')
    .get();

  return snap.docs.map((d) => d.data() as AdvanceCreditRecord);
}
