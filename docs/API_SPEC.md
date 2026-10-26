# API_SPEC.md — Backend Operations

## Overview

Sensitive operations must use authenticated backend endpoints or Firebase callable functions.

Exact transport implementation may be selected during development.

## Authentication Operations

### resolveMobileLogin

Purpose:
Resolve a registered mobile number to a secure authentication identity.

Requirements:
- Rate limited
- Enumeration resistant
- No password storage
- No unauthorized account disclosure

### updateMemberProfile

Purpose:
Update permitted member details.

Requires:
- Authentication
- Ownership of profile
- Verification for mobile number changes

## Admin Operations

### createAdmin

Creates an Admin account.

Requires active Admin authorization.

### disableAdmin

Disables an Admin account.

Must prevent self-disable and final-Admin disable.

## Maintenance Operations

### generateMonthlyBills

Creates monthly bills.

Requirements:
- Idempotent
- Server-authorized
- Category rate snapshot
- Duplicate prevention

### createSpecialCharge

Creates selected flat assessments.

Requires Admin authorization.

### assessLatePenalties

Applies configured penalties.

Must prevent duplicates.

## Payment Operations

### postPayment

Inputs:
- Flat ID
- Amount
- Payment date
- Payment mode
- Selected allocations
- Optional advance amount
- Idempotency key

Requirements:
- Admin authorization
- Validation
- Atomic posting
- Audit log
- Receipt generation request

### applyAdvanceCredit

Inputs:
- Credit ID
- Selected target bills
- Amounts
- Idempotency key

Requirements:
- Admin authorization
- Sufficient credit
- Valid target balances
- Atomic updates

### reversePayment

Inputs:
- Payment ID
- Reversal reason
- Idempotency key

Requirements:
- Admin authorization
- Valid reversal state
- Compensating ledger entry
- Receipt cancellation
- Audit log

## Income and Expense Operations

### postIncome

Creates non-maintenance income.

### postExpense

Creates an expense.

### reverseIncome

Reverses a posted income entry.

### reverseExpense

Reverses a posted expense.

All must use trusted financial services.

## Reports

### getFinancialReport

Inputs:
- Report type
- Date range
- Filters

Requirements:
- Admin authorization
- Server-calculated results
- Correct financial year handling

### exportFinancialReport

Generates Excel or PDF exports.

## Common Error Format

Return structured errors containing:

- Error code
- Safe message
- Validation details where appropriate
- Request ID

Do not expose internal secrets or stack traces.

## Idempotency

Financial mutation requests must accept an idempotency key.

Retrying the same request must return the original committed result rather than creating a duplicate transaction.

## Validation

Use Zod schemas or equivalent shared validation.

Never trust client-provided calculated totals.

## API Documentation

During implementation, document:

- Exact endpoint or function name
- Input schema
- Output schema
- Authorization
- Errors
- Side effects
- Idempotency behavior
- Test cases