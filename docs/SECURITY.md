# SECURITY.md — Security and Authorization

## Security Objective

Protect society financial records, member information, administrative privileges, and payment history.

## Authentication

Use Firebase Authentication.

Member login uses mobile number and password through a secure identity mapping.

Passwords must never be stored in Firestore.

Use secure session handling.

## Roles

ADMIN:
- Full society management access.

MEMBER:
- Access to personal profile and linked flats only.

All authorization must be enforced server-side.

## Admin Security

- Verify active Admin status before privileged operations.
- Log Admin creation and disabling.
- Prevent self-disable.
- Prevent disabling the final active Admin.
- Require reauthentication for sensitive account changes where appropriate.

## Member Security

Members may only read financial records associated with their authorized flat relationships.

Never trust a flat ID submitted by a client without checking ownership.

Historical ownership must not automatically grant unrestricted access to current owner records.

## Firestore Rules

Default-deny all unauthorized access.

Use explicit collection permissions.

Deny direct client writes to:

- Financial ledger
- Posted payments
- Payment allocations
- Advance applications
- Billing jobs
- Financial summaries
- Audit logs
- Receipt sequences

These writes must occur through trusted backend services.

## Cloud Functions

Every sensitive function must:

1. Verify authentication.
2. Verify account status.
3. Verify role or ownership.
4. Validate input.
5. Check idempotency.
6. Execute trusted business logic.
7. Write audit records.
8. Return safe error responses.

## Storage

Protect:

- Receipt PDFs
- Expense attachments
- Notice attachments
- Society configuration files

Use authorized access and appropriate file size/type limits.

## Secrets

Never commit:

- Private keys
- Service account credentials
- Passwords
- API secrets
- Production environment files

Use secure server-side secret management.

## Audit Logging

Log financial and administrative changes.

Audit logs must not be editable by ordinary users or Admin clients.

Use server timestamps.

## Security Testing

Test:

- Unauthorized Admin access
- Cross-member data access
- Forged flat IDs
- Disabled accounts
- Unauthorized financial writes
- Duplicate submissions
- Receipt download authorization
- Storage access controls
- Mobile authentication enumeration
- Rate limiting
- Ownership transfer permissions

## Production Requirement

No production deployment until critical authorization and financial mutation tests pass.