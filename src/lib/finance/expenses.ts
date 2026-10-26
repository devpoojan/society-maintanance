import { adminDb } from '@/lib/firebase/admin';
import { ExpenseRecord, FinanceCategory, EntryStatus } from '@/types/incomeExpense';
import { PaymentMode } from '@/types/payment';
import { Paise } from '@/lib/formatting/currency';
import { postLedgerEntryInTransaction, postReversalEntryInTransaction } from './ledger';
import { recordAuditLogInTransaction } from './audit';

export interface PostExpenseParams {
  title: string;
  categoryId: string;
  amountPaise: Paise;
  expenseDate: string; // YYYY-MM-DD
  vendorName?: string | null;
  paymentMode: PaymentMode;
  referenceNumber?: string | null;
  description?: string;
  attachmentPath?: string | null;
  actorUid: string;
}

/**
 * Authoritatively posts a society expense record.
 *
 * Guarantees:
 * - Atomic transaction recording
 * - Immediate cash ledger entry (PAYMENT)
 * - Synchronous update to financial_summaries/main (reduces available balance, increases total expenses)
 */
export async function postExpense(params: PostExpenseParams): Promise<ExpenseRecord> {
  const {
    title,
    categoryId,
    amountPaise,
    expenseDate,
    vendorName = null,
    paymentMode,
    referenceNumber = null,
    description,
    attachmentPath = null,
    actorUid,
  } = params;

  if (!title?.trim()) {
    throw new Error('Expense title is required.');
  }
  if (amountPaise <= 0) {
    throw new Error('Expense amount must be greater than zero.');
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(expenseDate)) {
    throw new Error('Invalid expenseDate format. Expected YYYY-MM-DD.');
  }

  // Lookup category name
  const catDoc = await adminDb.collection('finance_categories').doc(categoryId).get();
  const categoryName = catDoc.exists ? (catDoc.data() as FinanceCategory).name : 'Other Expense';

  const now = new Date().toISOString();
  const expenseId = `expense_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

  return await adminDb.runTransaction(async (transaction) => {
    const expenseRef = adminDb.collection('expenses').doc(expenseId);

    const record: ExpenseRecord = {
      id: expenseId,
      title: title.trim(),
      categoryId,
      categoryName,
      amountPaise,
      expenseDate,
      vendorName: vendorName?.trim() || null,
      paymentMode,
      referenceNumber,
      description: description?.trim() || '',
      attachmentPath,
      status: 'POSTED',
      createdBy: actorUid,
      createdAt: now,
      updatedAt: now,
    };

    transaction.set(expenseRef, record);

    // Post to financial ledger (PAYMENT / Cash outflow)
    await postLedgerEntryInTransaction(transaction, {
      transactionGroupId: `TX_EXPENSE_${expenseId}`,
      sourceType: 'EXPENSE',
      sourceId: expenseId,
      entryType: 'PAYMENT',
      amountPaise,
      signedAmountPaise: -amountPaise, // Cash deduction
      effectiveDate: expenseDate,
      actorUid,
      notes: `Expense: ${title.trim()} (${categoryName})${vendorName ? ` - Vendor: ${vendorName}` : ''}`,
    });

    recordAuditLogInTransaction(transaction, {
      actorUid,
      actorRole: 'ADMIN',
      action: 'POST_EXPENSE',
      entityType: 'expenses',
      entityId: expenseId,
      newValues: {
        title,
        amountPaise,
        categoryId,
        expenseDate,
        paymentMode,
        vendorName,
      },
      relatedTransactionId: expenseId,
    });

    return record;
  });
}

/**
 * Reverses a posted expense record and registers a compensating ledger reversal,
 * restoring the deducted available balance.
 */
export async function reverseExpense(params: {
  expenseId: string;
  reversalReason: string;
  actorUid: string;
}): Promise<ExpenseRecord> {
  const { expenseId, reversalReason, actorUid } = params;
  const now = new Date().toISOString();

  if (!reversalReason?.trim()) {
    throw new Error('Reversal reason is required.');
  }

  return await adminDb.runTransaction(async (transaction) => {
    const expenseRef = adminDb.collection('expenses').doc(expenseId);
    const expenseDoc = await transaction.get(expenseRef);

    if (!expenseDoc.exists) {
      throw new Error(`Expense record "${expenseId}" not found.`);
    }

    const expense = expenseDoc.data() as ExpenseRecord;
    if (expense.status === 'REVERSED') {
      throw new Error('This expense record has already been reversed.');
    }

    // Find original ledger entry
    const ledgerSnap = await adminDb
      .collection('financial_ledger')
      .where('sourceId', '==', expenseId)
      .where('entryType', '==', 'PAYMENT')
      .limit(1)
      .get();

    if (!ledgerSnap.empty) {
      const origEntryId = ledgerSnap.docs[0].id;
      await postReversalEntryInTransaction(
        transaction,
        origEntryId,
        actorUid,
        `Reversal of expense "${expense.title}": ${reversalReason}`
      );
    }

    const updatedRecord: ExpenseRecord = {
      ...expense,
      status: 'REVERSED',
      reversalReason,
      reversedAt: now,
      reversedBy: actorUid,
      updatedAt: now,
    };

    transaction.update(expenseRef, {
      status: 'REVERSED',
      reversalReason,
      reversedAt: now,
      reversedBy: actorUid,
      updatedAt: now,
    });

    recordAuditLogInTransaction(transaction, {
      actorUid,
      actorRole: 'ADMIN',
      action: 'REVERSE_EXPENSE',
      entityType: 'expenses',
      entityId: expenseId,
      reason: reversalReason,
      previousValues: { status: 'POSTED' },
      newValues: { status: 'REVERSED' },
      relatedTransactionId: expenseId,
    });

    return updatedRecord;
  });
}

/**
 * Retrieves expense records with optional filtering.
 */
export async function getExpenseList(filters?: {
  categoryId?: string;
  status?: EntryStatus;
  limit?: number;
}): Promise<ExpenseRecord[]> {
  let query: FirebaseFirestore.Query = adminDb.collection('expenses');

  if (filters?.categoryId) {
    query = query.where('categoryId', '==', filters.categoryId);
  }
  if (filters?.status) {
    query = query.where('status', '==', filters.status);
  }

  const snap = await query.orderBy('expenseDate', 'desc').limit(filters?.limit || 100).get();
  return snap.docs.map((d) => d.data() as ExpenseRecord);
}
