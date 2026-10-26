import { adminDb } from '@/lib/firebase/admin';
import { AuditLogEntry } from '@/types/finance';
import type { Transaction } from 'firebase-admin/firestore';

export interface AuditLogParams {
  actorUid: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  previousValues?: Record<string, any> | null;
  newValues?: Record<string, any> | null;
  reason?: string | null;
  relatedTransactionId?: string | null;
}

export function generateAuditId(): string {
  const rand = Math.random().toString(36).substring(2, 8);
  return `audit_${Date.now()}_${rand}`;
}

/**
 * Queues an audit log write within an ongoing Firestore transaction.
 */
export function recordAuditLogInTransaction(
  transaction: Transaction,
  params: AuditLogParams
): string {
  const auditId = generateAuditId();
  const docRef = adminDb.collection('audit_logs').doc(auditId);

  const entry: AuditLogEntry = {
    auditId,
    actorUid: params.actorUid,
    actorRole: params.actorRole,
    action: params.action,
    entityType: params.entityType,
    entityId: params.entityId,
    previousValues: params.previousValues || null,
    newValues: params.newValues || null,
    reason: params.reason || null,
    relatedTransactionId: params.relatedTransactionId || null,
    createdAt: new Date().toISOString(),
  };

  transaction.set(docRef, entry);
  return auditId;
}

/**
 * Writes an audit log entry directly to Firestore.
 */
export async function recordAuditLog(params: AuditLogParams): Promise<string> {
  const auditId = generateAuditId();
  const docRef = adminDb.collection('audit_logs').doc(auditId);

  const entry: AuditLogEntry = {
    auditId,
    actorUid: params.actorUid,
    actorRole: params.actorRole,
    action: params.action,
    entityType: params.entityType,
    entityId: params.entityId,
    previousValues: params.previousValues || null,
    newValues: params.newValues || null,
    reason: params.reason || null,
    relatedTransactionId: params.relatedTransactionId || null,
    createdAt: new Date().toISOString(),
  };

  await docRef.set(entry);
  return auditId;
}
