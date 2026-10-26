import { adminDb } from '@/lib/firebase/admin';
import { IdempotencyRecord } from '@/types/finance';
import type { Transaction } from 'firebase-admin/firestore';

/**
 * Checks if an idempotency key has already been executed inside a Firestore transaction.
 * Returns the committed result payload if already executed, or null if this is a new operation.
 */
export async function checkIdempotencyInTransaction(
  transaction: Transaction,
  key: string
): Promise<any | null> {
  if (!key) return null;
  const docRef = adminDb.collection('idempotency_keys').doc(key);
  const doc = await transaction.get(docRef);

  if (doc.exists) {
    const data = doc.data() as IdempotencyRecord;
    return data.resultPayload;
  }
  return null;
}

/**
 * Records an idempotency key inside a Firestore transaction.
 */
export function recordIdempotencyInTransaction(
  transaction: Transaction,
  key: string,
  operationType: string,
  resultPayload: any,
  actorUid: string
): void {
  if (!key) return;
  const docRef = adminDb.collection('idempotency_keys').doc(key);
  const record: IdempotencyRecord = {
    key,
    operationType,
    resultPayload,
    createdAt: new Date().toISOString(),
    createdBy: actorUid,
  };
  transaction.set(docRef, record);
}

/**
 * Standalone lookup for idempotency key outside of transactions.
 */
export async function getIdempotentResult(key: string): Promise<any | null> {
  if (!key) return null;
  const doc = await adminDb.collection('idempotency_keys').doc(key).get();
  if (doc.exists) {
    return (doc.data() as IdempotencyRecord).resultPayload;
  }
  return null;
}
