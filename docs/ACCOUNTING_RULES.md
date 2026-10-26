# ACCOUNTING_RULES.md — Financial Business Rules

## Purpose

Define the authoritative financial behavior of the Society Maintenance & Expense Management System.

Financial correctness takes priority over UI convenience.

## 1. Money Representation

Store all money as integer paise.

Examples:

₹1,000 = 100000 paise

₹1,250.50 = 125050 paise

Never use JavaScript floating-point arithmetic as the authoritative representation of money.

## 2. Available Balance

Available Balance = Opening Funds + Cash Receipts - Cash Payments + Approved Adjustments

Cash receipts include:

- Maintenance payments
- Advance payments
- Special charge payments
- Penalty payments
- Other income

Cash payments include:

- Society expenses
- Approved refunds, if implemented

Outstanding bills do not increase available funds.

## 3. Maintenance Billing

One regular maintenance bill per eligible flat per month.

Bill generation must be idempotent.

Each bill stores its original maintenance rate.

Rate changes must not retroactively change historical bills.

## 4. Payment Allocation

Admins manually select the bills or charges receiving payment.

No automatic oldest-first allocation.

One payment can cover multiple bills.

Partial payments are supported.

Total allocations plus any explicitly recorded advance amount must equal the payment amount.

Allocations cannot exceed target outstanding balances.

## 5. Advance Payments

An advance payment increases available funds when received.

It also creates an unapplied advance credit.

Applying advance credit reduces the credit balance and the target bill's outstanding amount.

Advance application does not create another cash receipt.

Future advance applications require explicit Admin selection.

## 6. Opening Dues

Opening dues are amounts owed by members before the application's opening date.

They are receivables, not available cash.

Collecting an opening due increases available funds when the payment is received.

Do not add opening dues to the opening cash balance.

## 7. Late Penalties

Penalties must follow the configured policy.

The policy must include:

- Enabled status
- Fixed or percentage calculation
- Grace period
- Assessment frequency
- Effective date

Do not assess duplicate penalties for the same bill and penalty period.

Posted penalties must remain traceable.

## 8. Special Charges

Special charges create receivables for selected flats.

Creating a special charge does not immediately increase available funds.

Funds increase only when payment is received.

## 9. Income

Other income increases available funds when received.

Maintenance payments must not also be entered as other income.

Advance applications must not be recorded as new cash income.

## 10. Expenses

Posted paid expenses reduce available funds.

Each expense must create an appropriate ledger entry.

Expense reversals must reverse the original financial effect.

## 11. Reversals

Never overwrite a posted transaction.

Use a compensating reversal transaction.

Each reversal must reference the original transaction.

Maintain:

- Original record
- Reversal record
- Actor
- Timestamp
- Reason

## 12. Receipts

Each confirmed payment must have a unique receipt number.

Receipt generation must not duplicate financial posting.

Reversed payments must have cancelled receipt status.

Historical receipt data must remain traceable.

## 13. Reconciliation

The system must regularly verify:

- Ledger-derived available balance equals dashboard available balance.
- Payment allocations do not exceed payment totals.
- Bill outstanding balances are correct.
- Advance balances are non-negative.
- Reversed transactions have corresponding reversal records.
- Duplicate monthly bills do not exist.
- Receipt numbers are unique.

## 14. Example: Partial Payment

Maintenance bill: ₹1,500

Payment received: ₹1,000

Result:

- Bill paid amount: ₹1,000
- Bill outstanding: ₹500
- Available funds increase: ₹1,000

## 15. Example: Advance Payment

Advance received: ₹6,000

Available funds increase by ₹6,000.

Advance credit balance becomes ₹6,000.

Later, Admin applies ₹1,000 to a monthly bill.

Result:

- Advance credit balance: ₹5,000
- Bill outstanding decreases by ₹1,000
- Available funds do not increase again

## 16. Example: Expense

Available balance: ₹50,000

Security expense: ₹10,000

New available balance: ₹40,000

## 17. Example: Reversal

Incorrect payment: ₹15,000

Reverse original payment.

Create a new correct payment of ₹1,500.

Preserve both the original and reversal records.

The net increase in available funds from these records is ₹1,500.

## 18. Concurrency

All financial mutations must be atomic and idempotent.

Two Admins must not be able to allocate the same outstanding amount twice.

Use Firestore transactions or an equivalent safe transactional mechanism.

## 19. Financial Reporting

Distinguish:

- Cash collected
- Maintenance billed
- Outstanding dues
- Advance credits
- Other income
- Expenses
- Available balance

Do not label cash collections as accrual revenue without defining the accounting basis.

## 20. Unresolved Implementation Details

Before production, explicitly define:

- Financial statement accounting basis
- Refund policy
- Cheque clearance handling
- Reversal behavior after advance credit has already been consumed
- Penalty calculation and rounding conventions
- Treatment of ownership transfers with outstanding dues

Do not invent accounting policies when they affect real money.

Request approval for these policies before implementing the affected production workflow.