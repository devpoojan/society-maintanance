# DECISIONS.md — Product Decision Log

## Purpose

Record approved product decisions and distinguish them from implementation assumptions.

## Approved Decisions

| ID | Decision |
|---|---|
| D001 | Single society only |
| D002 | Multiple Admins |
| D003 | Equal Admin permissions |
| D004 | Any Admin can manage Admin accounts |
| D005 | Owner-only Member Portal |
| D006 | Mobile number + password login |
| D007 | Flexible blocks/wings |
| D008 | Category-based maintenance |
| D009 | Automatic monthly billing |
| D010 | Monthly billing cycle only |
| D011 | Manual Admin payment entry |
| D012 | Manual bill allocation |
| D013 | Partial payments |
| D014 | Advance maintenance payments |
| D015 | Admin-configurable late penalties |
| D016 | Special charges |
| D017 | Detailed expense management |
| D018 | Other income management |
| D019 | Combined available balance |
| D020 | Complete opening balances and dues |
| D021 | Automatic PDF receipts |
| D022 | Correction through audit history |
| D023 | Advanced financial analytics |
| D024 | Detailed Member Dashboard |
| D025 | Personal financial visibility only |
| D026 | Basic notice board |
| D027 | In-app reminders only |
| D028 | English + Gujarati |
| D029 | Professional SaaS design |
| D030 | Progressive Web App |
| D031 | Real-time dashboard |
| D032 | Manual Excel export backup |
| D033 | Manual flat entry + Excel import |
| D034 | Limited member profile editing |
| D035 | Indian financial year |
| D036 | Initial setup wizard |

## Implementation Interpretations

The following rules clarify how approved decisions work together:

- Advance credits require Admin-selected bill allocation.
- Opening dues do not increase available cash.
- Applying an advance does not create another cash receipt.
- Receipt generation failure must not duplicate payment posting.
- Historical rate changes must not modify issued bills.
- Combined balance does not require separate cash and bank ledgers.

## Pending Technical Policy Decisions

These are not additional product modules.

They must be resolved before the affected production workflow is released.

- Refund handling
- Cheque clearance handling
- Reversal of consumed advance credits
- Accounting basis for formal income statements
- Ownership-transfer liability treatment
- Penalty rounding conventions
- Recovery method for lost member passwords

## Decision Change Process

When a requirement changes:

1. Record the new decision.
2. Identify the previous decision it supersedes.
3. Update the PRD.
4. Update affected technical documentation.
5. Update implementation tasks.
6. Add migration steps if existing data is affected.

Do not silently change approved decisions.