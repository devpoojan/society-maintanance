import { adminDb } from '@/lib/firebase/admin';
import type { Transaction } from 'firebase-admin/firestore';

/**
 * Generates an atomic sequential receipt number for a given year within a Firestore transaction.
 * Format: REC-YYYY-00001 (5 digits padded)
 */
export async function generateReceiptNumberInTransaction(
  transaction: Transaction,
  year: number = new Date().getFullYear()
): Promise<string> {
  const counterRef = adminDb.collection('counters').doc(`receipts_${year}`);
  const counterDoc = await transaction.get(counterRef);

  let nextSeq = 1;
  if (counterDoc.exists) {
    const data = counterDoc.data();
    nextSeq = (data?.currentSeq || 0) + 1;
  }

  transaction.set(counterRef, {
    year,
    currentSeq: nextSeq,
    updatedAt: new Date().toISOString(),
  });

  const paddedSeq = nextSeq.toString().padStart(5, '0');
  return `REC-${year}-${paddedSeq}`;
}
