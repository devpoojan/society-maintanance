import { adminDb } from '@/lib/firebase/admin';
import { IncomeRecord, FinanceCategory, EntryStatus } from '@/types/incomeExpense';
import { PaymentMode } from '@/types/payment';
import { Paise } from '@/lib/formatting/currency';
import { postLedgerEntryInTransaction, postReversalEntryInTransaction } from './ledger';
import { recordAuditLogInTransaction } from './audit';

export interface PostIncomeParams {
  title: string;
  categoryId: string;
  amountPaise: Paise;
  incomeDate: string; // YYYY-MM-DD
  paymentMode: PaymentMode;
  referenceNumber?: string | null;
  description?: string;
  attachmentPath?: string | null;
  actorUid: string;
}

/**
 * Authoritatively posts a non-maintenance society income record.
 *
 * Guarantees:
 * - Atomic transaction recording
 * - Immediate cash ledger entry (RECEIPT)
 * - Synchronous update to financial_summaries/main available balance
 */
export async function postIncome(params: PostIncomeParams): Promise<IncomeRecord> {
  const {
    title,
    categoryId,
    amountPaise,
    incomeDate,
    paymentMode,
    referenceNumber = null,
    description,
    attachmentPath = null,
    actorUid,
  } = params;

  if (!title?.trim()) {
    throw new Error('Income title is required.');
  }
  if (amountPaise <= 0) {
    throw new Error('Income amount must be greater than zero.');
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(incomeDate)) {
    throw new Error('Invalid incomeDate format. Expected YYYY-MM-DD.');
  }

  // Lookup category name
  const catDoc = await adminDb.collection('finance_categories').doc(categoryId).get();
  const categoryName = catDoc.exists ? (catDoc.data() as FinanceCategory).name : 'Other Income';

  const now = new Date().toISOString();
  const incomeId = `income_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

  return await adminDb.runTransaction(async (transaction) => {
    const incomeRef = adminDb.collection('income').doc(incomeId);

    const record: IncomeRecord = {
      id: incomeId,
      title: title.trim(),
      categoryId,
      categoryName,
      amountPaise,
      incomeDate,
      paymentMode,
      referenceNumber,
      description: description?.trim() || '',
      attachmentPath,
      status: 'POSTED',
      createdBy: actorUid,
      createdAt: now,
      updatedAt: now,
    };

    transaction.set(incomeRef, record);

    // Post to financial ledger (RECEIPT)
    await postLedgerEntryInTransaction(transaction, {
      transactionGroupId: `TX_INCOME_${incomeId}`,
      sourceType: 'OTHER_INCOME',
      sourceId: incomeId,
      entryType: 'RECEIPT',
      amountPaise,
      signedAmountPaise: amountPaise,
      effectiveDate: incomeDate,
      actorUid,
      notes: `Other Income: ${title.trim()} (${categoryName})`,
    });

    recordAuditLogInTransaction(transaction, {
      actorUid,
      actorRole: 'ADMIN',
      action: 'POST_INCOME',
      entityType: 'income',
      entityId: incomeId,
      newValues: {
        title,
        amountPaise,
        categoryId,
        incomeDate,
        paymentMode,
      },
      relatedTransactionId: incomeId,
    });

    return record;
  });
}

/**
 * Reverses a posted income record and registers a compensating ledger reversal.
 */
export async function reverseIncome(params: {
  incomeId: string;
  reversalReason: string;
  actorUid: string;
}): Promise<IncomeRecord> {
  const { incomeId, reversalReason, actorUid } = params;
  const now = new Date().toISOString();

  if (!reversalReason?.trim()) {
    throw new Error('Reversal reason is required.');
  }

  return await adminDb.runTransaction(async (transaction) => {
    const incomeRef = adminDb.collection('income').doc(incomeId);
    const incomeDoc = await transaction.get(incomeRef);

    if (!incomeDoc.exists) {
      throw new Error(`Income record "${incomeId}" not found.`);
    }

    const income = incomeDoc.data() as IncomeRecord;
    if (income.status === 'REVERSED') {
      throw new Error('This income record has already been reversed.');
    }

    // Find original ledger entry
    const ledgerSnap = await adminDb
      .collection('financial_ledger')
      .where('sourceId', '==', incomeId)
      .where('entryType', '==', 'RECEIPT')
      .limit(1)
      .get();

    if (!ledgerSnap.empty) {
      const origEntryId = ledgerSnap.docs[0].id;
      await postReversalEntryInTransaction(
        transaction,
        origEntryId,
        actorUid,
        `Reversal of income "${income.title}": ${reversalReason}`
      );
    }

    const updatedRecord: IncomeRecord = {
      ...income,
      status: 'REVERSED',
      reversalReason,
      reversedAt: now,
      reversedBy: actorUid,
      updatedAt: now,
    };

    transaction.update(incomeRef, {
      status: 'REVERSED',
      reversalReason,
      reversedAt: now,
      reversedBy: actorUid,
      updatedAt: now,
    });

    recordAuditLogInTransaction(transaction, {
      actorUid,
      actorRole: 'ADMIN',
      action: 'REVERSE_INCOME',
      entityType: 'income',
      entityId: incomeId,
      reason: reversalReason,
      previousValues: { status: 'POSTED' },
      newValues: { status: 'REVERSED' },
      relatedTransactionId: incomeId,
    });

    return updatedRecord;
  });
}

/**
 * Retrieves income records with optional filtering.
 */
export async function getIncomeList(filters?: {
  categoryId?: string;
  status?: EntryStatus;
  limit?: number;
}): Promise<IncomeRecord[]> {
  let query: FirebaseFirestore.Query = adminDb.collection('income');

  if (filters?.categoryId) {
    query = query.where('categoryId', '==', filters.categoryId);
  }
  if (filters?.status) {
    query = query.where('status', '==', filters.status);
  }

  const snap = await query.orderBy('incomeDate', 'desc').limit(filters?.limit || 100).get();
  return snap.docs.map((d) => d.data() as IncomeRecord);
}
