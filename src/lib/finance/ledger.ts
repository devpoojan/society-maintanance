import { adminDb } from '@/lib/firebase/admin';
import { LedgerEntry, LedgerEntryType, LedgerSourceType, FinancialSummary } from '@/types/finance';
import { Paise, addPaise, subtractPaise } from '@/lib/formatting/currency';
import type { Transaction } from 'firebase-admin/firestore';

export interface PostLedgerEntryParams {
  transactionGroupId: string;
  sourceType: LedgerSourceType;
  sourceId: string;
  entryType: LedgerEntryType;
  amountPaise: Paise;
  signedAmountPaise: Paise;
  effectiveDate: string; // YYYY-MM-DD
  actorUid: string;
  reversalOf?: string | null;
  notes?: string;
}

export function generateLedgerEntryId(): string {
  const rand = Math.random().toString(36).substring(2, 9);
  return `ledger_${Date.now()}_${rand}`;
}

/**
 * Posts an immutable entry to financial_ledger inside a Firestore transaction
 * and synchronously updates the main financial summary.
 */
export async function postLedgerEntryInTransaction(
  transaction: Transaction,
  params: PostLedgerEntryParams
): Promise<LedgerEntry> {
  if (params.amountPaise < 0) {
    throw new Error('Ledger entry amount must be a non-negative integer.');
  }

  const entryId = generateLedgerEntryId();
  const ledgerDocRef = adminDb.collection('financial_ledger').doc(entryId);
  const now = new Date().toISOString();

  const entry: LedgerEntry = {
    entryId,
    transactionGroupId: params.transactionGroupId,
    sourceType: params.sourceType,
    sourceId: params.sourceId,
    entryType: params.entryType,
    amountPaise: params.amountPaise,
    signedAmountPaise: params.signedAmountPaise,
    effectiveDate: params.effectiveDate,
    createdAt: now,
    createdBy: params.actorUid,
    reversalOf: params.reversalOf || null,
    notes: params.notes,
  };

  transaction.set(ledgerDocRef, entry);

  // Update financial_summaries/main
  const summaryRef = adminDb.collection('financial_summaries').doc('main');
  const summaryDoc = await transaction.get(summaryRef);

  let summary: FinancialSummary;
  if (!summaryDoc.exists) {
    summary = {
      availableBalancePaise: params.signedAmountPaise,
      openingBalancePaise: params.entryType === 'OPENING' ? params.signedAmountPaise : 0,
      totalCollectedPaise: params.entryType === 'RECEIPT' ? params.amountPaise : 0,
      totalExpensesPaise: params.sourceType === 'EXPENSE' && params.entryType === 'PAYMENT' ? params.amountPaise : 0,
      outstandingDuesPaise: 0,
      advanceBalancePaise: params.sourceType === 'ADVANCE_PAYMENT' ? params.amountPaise : 0,
      updatedAt: now,
    };
  } else {
    const prev = summaryDoc.data() as FinancialSummary;
    const newAvailable = addPaise(prev.availableBalancePaise, params.signedAmountPaise);

    let newCollected = prev.totalCollectedPaise;
    if (params.entryType === 'RECEIPT') {
      newCollected = addPaise(newCollected, params.amountPaise);
    } else if (params.entryType === 'REVERSAL' && params.signedAmountPaise < 0) {
      // Reversing a receipt
      newCollected = subtractPaise(newCollected, params.amountPaise);
    }

    let newExpenses = prev.totalExpensesPaise;
    if (params.sourceType === 'EXPENSE') {
      if (params.entryType === 'PAYMENT') {
        newExpenses = addPaise(newExpenses, params.amountPaise);
      } else if (params.entryType === 'REVERSAL') {
        newExpenses = subtractPaise(newExpenses, params.amountPaise);
      }
    }

    summary = {
      ...prev,
      availableBalancePaise: newAvailable,
      totalCollectedPaise: Math.max(0, newCollected),
      totalExpensesPaise: Math.max(0, newExpenses),
      updatedAt: now,
    };
  }

  transaction.set(summaryRef, summary, { merge: true });

  return entry;
}

/**
 * Posts a compensating reversal entry in a transaction.
 */
export async function postReversalEntryInTransaction(
  transaction: Transaction,
  originalEntryId: string,
  actorUid: string,
  reason: string
): Promise<LedgerEntry> {
  const origDocRef = adminDb.collection('financial_ledger').doc(originalEntryId);
  const origDoc = await transaction.get(origDocRef);

  if (!origDoc.exists) {
    throw new Error(`Original ledger entry "${originalEntryId}" does not exist.`);
  }

  const originalEntry = origDoc.data() as LedgerEntry;

  if (originalEntry.entryType === 'REVERSAL') {
    throw new Error('Cannot reverse an entry that is already a reversal.');
  }

  // Check if this entry has already been reversed
  const existingReversals = await transaction.get(
    adminDb.collection('financial_ledger').where('reversalOf', '==', originalEntryId)
  );

  if (!existingReversals.empty) {
    throw new Error(`Ledger entry "${originalEntryId}" has already been reversed.`);
  }

  const today = new Date().toISOString().split('T')[0];

  return postLedgerEntryInTransaction(transaction, {
    transactionGroupId: `rev_${originalEntry.transactionGroupId}`,
    sourceType: originalEntry.sourceType,
    sourceId: originalEntry.sourceId,
    entryType: 'REVERSAL',
    amountPaise: originalEntry.amountPaise,
    signedAmountPaise: -originalEntry.signedAmountPaise, // Compensating negative of original effect
    effectiveDate: today,
    actorUid,
    reversalOf: originalEntryId,
    notes: `Reversal of ${originalEntryId}: ${reason}`,
  });
}

/**
 * Fetches the current authoritative financial summary.
 */
export async function getFinancialSummary(): Promise<FinancialSummary> {
  const doc = await adminDb.collection('financial_summaries').doc('main').get();
  if (doc.exists) {
    return doc.data() as FinancialSummary;
  }
  return {
    availableBalancePaise: 0,
    openingBalancePaise: 0,
    totalCollectedPaise: 0,
    totalExpensesPaise: 0,
    outstandingDuesPaise: 0,
    advanceBalancePaise: 0,
    updatedAt: new Date().toISOString(),
  };
}
