# TESTING.md — Quality Assurance

## Testing Objective

Verify financial correctness, security, functionality, localization, and reliability.

## Unit Tests

Test:

- Currency conversion
- Monetary rounding
- Maintenance calculations
- Due date calculations
- Financial year calculations
- Penalty calculations
- Payment allocation validation
- Advance balance calculations

## Integration Tests

Test:

- Payment posting
- Multiple bill allocations
- Partial payments
- Advance receipts
- Advance applications
- Income posting
- Expense posting
- Reversals
- Financial summary updates
- Receipt creation

## Concurrency Tests

Test:

- Two Admins posting payments simultaneously
- Duplicate payment requests
- Repeated scheduled billing execution
- Concurrent advance applications
- Concurrent allocations to the same bill

Expected result:

No duplicate financial posting or negative balances.

## Security Tests

Test:

- Member reading another member's bills
- Member editing financial records
- Member invoking Admin functions
- Disabled Admin invoking privileged functions
- Unauthorized receipt downloads
- Forged flat IDs
- Mobile authentication enumeration
- Account status enforcement

## End-to-End Tests

Test:

1. Admin login
2. Society setup
3. Flat creation
4. Member creation
5. Maintenance billing
6. Payment posting
7. Receipt download
8. Expense entry
9. Dashboard update
10. Member login
11. Member payment history
12. Language switching

## Financial Reconciliation

Verify:

- Ledger balance matches dashboard balance.
- Bill outstanding amounts are correct.
- Advance balances are correct.
- Reversals produce the correct net effect.
- No duplicate monthly bills exist.
- No duplicate receipt numbers exist.
- No duplicate penalty assessments exist.

## Localization Tests

Test:

- English interface
- Gujarati interface
- Gujarati form validation
- Gujarati receipt rendering
- Currency formatting
- Mobile layout with Gujarati text

## PWA Tests

Test:

- Android installation
- iPhone home-screen addition
- Desktop installation where supported
- Application updates
- Online-only financial operations

## Release Criteria

Do not deploy to production if:

- Financial reconciliation fails.
- Unauthorized financial access is possible.
- Duplicate payment posting is possible.
- Critical payment workflows are untested.
- Important financial records can be silently overwritten.

Document test results before release.