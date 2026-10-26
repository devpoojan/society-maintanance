import { adminDb } from '@/lib/firebase/admin';
import { ReconciliationReport, LedgerEntry, FinancialSummary } from '@/types/finance';
import { addPaise, subtractPaise, Paise } from '@/lib/formatting/currency';

/**
 * Runs a complete, authoritative financial reconciliation audit against the ledger.
 */
export async function runFinancialReconciliation(): Promise<ReconciliationReport> {
  const errors: string[] = [];
  const now = new Date().toISOString();

  // 1. Audit Financial Ledger Entries
  const ledgerSnapshot = await adminDb.collection('financial_ledger').get();
  let totalLedgerSignedPaise: Paise = 0;
  const reversalMap = new Set<string>();

  ledgerSnapshot.docs.forEach((doc) => {
    const entry = doc.data() as LedgerEntry;
    totalLedgerSignedPaise = addPaise(totalLedgerSignedPaise, entry.signedAmountPaise || 0);

    if (entry.entryType === 'REVERSAL' && entry.reversalOf) {
      if (reversalMap.has(entry.reversalOf)) {
        errors.push(`Duplicate reversal detected for entry "${entry.reversalOf}".`);
      } else {
        reversalMap.add(entry.reversalOf);
      }
    }
  });

  // 2. Audit Main Financial Summary
  const summaryDoc = await adminDb.collection('financial_summaries').doc('main').get();
  const summary = (summaryDoc.exists ? summaryDoc.data() : null) as FinancialSummary | null;
  const summaryBalancePaise = summary?.availableBalancePaise || 0;

  const discrepancyPaise = subtractPaise(totalLedgerSignedPaise, summaryBalancePaise);
  const ledgerEqualsSummary = discrepancyPaise === 0;

  if (!ledgerEqualsSummary) {
    errors.push(
      `Discrepancy detected: Ledger sum (${totalLedgerSignedPaise} paise) does not match summary balance (${summaryBalancePaise} paise). Difference: ${discrepancyPaise} paise.`
    );
  }

  // 3. Audit Bill Balances
  const billsSnapshot = await adminDb.collection('maintenance_bills').get();
  let billBalancesAccurate = true;

  billsSnapshot.docs.forEach((doc) => {
    const bill = doc.data();
    const base = bill.baseAmountPaise || 0;
    const penalty = bill.penaltyAmountPaise || 0;
    const paid = bill.paidAmountPaise || 0;
    const outstanding = bill.outstandingAmountPaise || 0;

    const expectedOutstanding = base + penalty - paid;
    if (outstanding !== expectedOutstanding) {
      billBalancesAccurate = false;
      errors.push(
        `Bill "${doc.id}" calculation error: base (${base}) + penalty (${penalty}) - paid (${paid}) = ${expectedOutstanding}, but outstanding is recorded as ${outstanding}.`
      );
    }

    if (paid < 0 || outstanding < 0) {
      billBalancesAccurate = false;
      errors.push(`Bill "${doc.id}" has negative balance values.`);
    }
  });

  // 4. Audit Advance Credits
  const advanceSnapshot = await adminDb.collection('advance_credits').get();
  let nonNegativeAdvanceBalances = true;

  advanceSnapshot.docs.forEach((doc) => {
    const credit = doc.data();
    const remaining = credit.remainingAmountPaise || 0;
    const original = credit.originalAmountPaise || 0;

    if (remaining < 0) {
      nonNegativeAdvanceBalances = false;
      errors.push(`Advance credit "${doc.id}" has negative remaining balance (${remaining} paise).`);
    }

    if (remaining > original) {
      nonNegativeAdvanceBalances = false;
      errors.push(`Advance credit "${doc.id}" remaining (${remaining}) exceeds original amount (${original}).`);
    }
  });

  // 5. Audit Receipts Uniqueness
  const receiptsSnapshot = await adminDb.collection('receipts').get();
  const seenReceiptNumbers = new Set<string>();
  let receiptsUnique = true;

  receiptsSnapshot.docs.forEach((doc) => {
    const rct = doc.data();
    if (rct.receiptNumber) {
      if (seenReceiptNumbers.has(rct.receiptNumber)) {
        receiptsUnique = false;
        errors.push(`Duplicate receipt number detected: "${rct.receiptNumber}".`);
      } else {
        seenReceiptNumbers.add(rct.receiptNumber);
      }
    }
  });

  const isReconciled =
    ledgerEqualsSummary &&
    billBalancesAccurate &&
    nonNegativeAdvanceBalances &&
    receiptsUnique &&
    errors.length === 0;

  return {
    isReconciled,
    ledgerBalancePaise: totalLedgerSignedPaise,
    summaryBalancePaise,
    discrepancyPaise,
    totalLedgerEntries: ledgerSnapshot.size,
    checks: {
      ledgerEqualsSummary,
      nonNegativeAdvanceBalances,
      billBalancesAccurate,
      receiptsUnique,
    },
    errors,
    reconciledAt: now,
  };
}

/**
 * Repairs derived financial summary from the immutable ledger source of truth.
 */
export async function repairFinancialSummaryFromLedger(): Promise<FinancialSummary> {
  const ledgerSnapshot = await adminDb.collection('financial_ledger').get();
  let availableBalancePaise: Paise = 0;
  let openingBalancePaise: Paise = 0;
  let totalCollectedPaise: Paise = 0;
  let totalExpensesPaise: Paise = 0;

  ledgerSnapshot.docs.forEach((doc) => {
    const entry = doc.data() as LedgerEntry;
    availableBalancePaise = addPaise(availableBalancePaise, entry.signedAmountPaise || 0);

    if (entry.entryType === 'OPENING') {
      openingBalancePaise = addPaise(openingBalancePaise, entry.signedAmountPaise || 0);
    } else if (entry.entryType === 'RECEIPT') {
      totalCollectedPaise = addPaise(totalCollectedPaise, entry.amountPaise || 0);
    } else if (entry.sourceType === 'EXPENSE' && entry.entryType === 'PAYMENT') {
      totalExpensesPaise = addPaise(totalExpensesPaise, entry.amountPaise || 0);
    } else if (entry.entryType === 'REVERSAL') {
      if (entry.signedAmountPaise < 0) {
        totalCollectedPaise = subtractPaise(totalCollectedPaise, entry.amountPaise || 0);
      } else {
        totalExpensesPaise = subtractPaise(totalExpensesPaise, entry.amountPaise || 0);
      }
    }
  });

  // Calculate outstanding dues from bills
  const billsSnapshot = await adminDb.collection('maintenance_bills').get();
  let outstandingDuesPaise: Paise = 0;
  billsSnapshot.docs.forEach((doc) => {
    const bill = doc.data();
    outstandingDuesPaise = addPaise(outstandingDuesPaise, bill.outstandingAmountPaise || 0);
  });

  // Calculate unapplied advance balance
  const advanceSnapshot = await adminDb
    .collection('advance_credits')
    .where('status', '==', 'ACTIVE')
    .get();
  let advanceBalancePaise: Paise = 0;
  advanceSnapshot.docs.forEach((doc) => {
    const credit = doc.data();
    advanceBalancePaise = addPaise(advanceBalancePaise, credit.remainingAmountPaise || 0);
  });

  const repairedSummary: FinancialSummary = {
    availableBalancePaise,
    openingBalancePaise,
    totalCollectedPaise: Math.max(0, totalCollectedPaise),
    totalExpensesPaise: Math.max(0, totalExpensesPaise),
    outstandingDuesPaise,
    advanceBalancePaise,
    updatedAt: new Date().toISOString(),
  };

  await adminDb.collection('financial_summaries').doc('main').set(repairedSummary);

  return repairedSummary;
}
