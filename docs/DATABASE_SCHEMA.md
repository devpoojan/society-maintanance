# DATABASE_SCHEMA.md — Firestore Data Model

## Database

Firebase Cloud Firestore.

All monetary amounts must be stored as integer paise.

All records must use immutable document identifiers.

Use Firestore timestamps for canonical dates.

## Collections

### users/{uid}

Fields:

- uid: string
- fullName: string
- mobileE164: string
- email: string | null
- role: ADMIN | MEMBER
- status: ACTIVE | DISABLED
- preferredLanguage: en | gu
- createdAt: timestamp
- updatedAt: timestamp

The Firebase Authentication UID is the primary identity.

### blocks/{blockId}

Fields:

- name: string
- normalizedName: string
- status: ACTIVE | INACTIVE
- createdAt: timestamp

### flats/{flatId}

Fields:

- flatNumber: string
- normalizedFlatNumber: string
- blockId: string | null
- categoryId: string
- currentOwnerUid: string | null
- status: ACTIVE | INACTIVE
- createdAt: timestamp
- updatedAt: timestamp

Use a canonical uniqueness key for block and flat number.

### ownerships/{ownershipId}

Fields:

- flatId: string
- memberUid: string
- startDate: timestamp
- endDate: timestamp | null
- status: ACTIVE | ENDED

### maintenance_categories/{categoryId}

Fields:

- name: string
- status: ACTIVE | INACTIVE
- createdAt: timestamp

### maintenance_rates/{rateId}

Fields:

- categoryId: string
- amountPaise: integer
- effectiveFrom: timestamp
- createdBy: string
- createdAt: timestamp

### maintenance_bills/{billId}

Fields:

- flatId: string
- ownerUidSnapshot: string | null
- billingPeriod: string
- categoryIdSnapshot: string
- baseAmountPaise: integer
- penaltyAmountPaise: integer
- paidAmountPaise: integer
- outstandingAmountPaise: integer
- dueDate: timestamp
- status: UNPAID | PARTIAL | PAID | OVERDUE
- createdAt: timestamp

Bill IDs must support deterministic uniqueness by flat and billing period.

### payments/{paymentId}

Fields:

- flatId: string
- memberUid: string | null
- amountPaise: integer
- paymentDate: timestamp
- paymentMode: CASH | UPI | BANK_TRANSFER | CHEQUE | OTHER
- referenceNumber: string | null
- status: POSTED | REVERSED
- idempotencyKey: string
- createdBy: string
- createdAt: timestamp

### payment_allocations/{allocationId}

Fields:

- paymentId: string
- targetType: MAINTENANCE | SPECIAL_CHARGE | PENALTY | OPENING_DUE
- targetId: string
- amountPaise: integer
- createdAt: timestamp

### advance_credits/{creditId}

Fields:

- flatId: string
- sourcePaymentId: string
- originalAmountPaise: integer
- remainingAmountPaise: integer
- status: ACTIVE | EXHAUSTED | REVERSED
- createdAt: timestamp

### advance_applications/{applicationId}

Fields:

- creditId: string
- targetType: string
- targetId: string
- amountPaise: integer
- createdBy: string
- createdAt: timestamp

### special_charges/{chargeId}

Fields:

- title: string
- description: string
- amountPaise: integer
- dueDate: timestamp
- status: ACTIVE | CANCELLED
- createdBy: string
- createdAt: timestamp

### special_charge_assessments/{assessmentId}

Fields:

- chargeId: string
- flatId: string
- amountPaise: integer
- paidAmountPaise: integer
- outstandingAmountPaise: integer
- status: UNPAID | PARTIAL | PAID | CANCELLED

### penalty_assessments/{penaltyId}

Fields:

- billId: string
- policyVersion: string
- assessmentPeriod: string
- amountPaise: integer
- status: ACTIVE | REVERSED
- createdAt: timestamp

### income/{incomeId}

Fields:

- title: string
- categoryId: string
- amountPaise: integer
- incomeDate: timestamp
- paymentMode: string
- referenceNumber: string | null
- attachmentPath: string | null
- status: POSTED | REVERSED
- createdBy: string
- createdAt: timestamp

### expenses/{expenseId}

Fields:

- title: string
- categoryId: string
- amountPaise: integer
- expenseDate: timestamp
- vendorName: string | null
- paymentMode: string
- referenceNumber: string | null
- attachmentPath: string | null
- status: POSTED | REVERSED
- createdBy: string
- createdAt: timestamp

### financial_ledger/{entryId}

Fields:

- entryId: string
- transactionGroupId: string
- sourceType: string
- sourceId: string
- entryType: OPENING | RECEIPT | PAYMENT | ADJUSTMENT | REVERSAL
- amountPaise: integer
- signedAmountPaise: integer
- effectiveDate: timestamp
- createdAt: timestamp
- createdBy: string
- reversalOf: string | null

Ledger entries must be immutable.

### receipts/{receiptId}

Fields:

- receiptNumber: string
- paymentId: string
- memberUidSnapshot: string | null
- flatId: string
- amountPaise: integer
- status: PENDING | GENERATED | CANCELLED | FAILED
- storagePath: string | null
- issuedAt: timestamp | null

### notices/{noticeId}

Fields:

- title: string
- description: string
- status: DRAFT | PUBLISHED | ARCHIVED
- isPinned: boolean
- attachmentPath: string | null
- publishedAt: timestamp | null
- createdBy: string

### audit_logs/{auditId}

Fields:

- actorUid: string
- action: string
- entityType: string
- entityId: string
- previousValues: map | null
- newValues: map | null
- reason: string | null
- createdAt: timestamp

### financial_summaries/{summaryId}

Stores server-maintained financial aggregates.

Examples:

- totalCollectedPaise
- totalExpensesPaise
- outstandingDuesPaise
- advanceBalancePaise
- availableBalancePaise
- updatedAt

### billing_jobs/{jobId}

Fields:

- billingPeriod: string
- status: PENDING | RUNNING | COMPLETED | FAILED
- startedAt: timestamp
- completedAt: timestamp | null
- generatedCount: integer
- failedCount: integer
- errorSummary: string | null

## Important Schema Rules

1. Do not use mobile numbers as document IDs.
2. Do not use owner names as unique identifiers.
3. Do not store passwords.
4. Do not store monetary amounts as floating-point numbers.
5. Do not store entire payment histories inside flat documents.
6. Do not delete posted financial records.
7. Use unique deterministic keys where duplication must be prevented.
8. Use server-side transactions for financial state changes.
9. Preserve owner and rate snapshots on historical bills.
10. Use appropriate composite indexes.

## Additional Implementation Notes

This document describes the conceptual schema.

Before production, define:

- Complete TypeScript interfaces
- Exact index definitions
- Data migration procedures
- Reconciliation routines
- Receipt sequence allocation
- Mobile authentication mapping
- Account recovery design
- Firestore transaction boundaries

Do not treat this document alone as a complete executable database implementation.