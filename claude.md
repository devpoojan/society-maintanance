# CLAUDE.md

## Project

Society Maintenance & Expense Management System.

This repository contains a production-oriented single-society financial management PWA.

## Mandatory Instructions

Read and follow `AGENTS.md` before beginning work.

Treat `MEMORY.md` as the project's current development context.

Read the relevant documentation inside `docs/` before implementing a feature.

## Working Method

Work incrementally.

For every substantial task:

1. Understand the requirement.
2. Inspect the relevant existing code.
3. Identify dependencies.
4. Propose a concise implementation plan.
5. Implement the smallest complete feature.
6. Validate functionality.
7. Run relevant tests.
8. Update project documentation.

Do not rebuild existing working features unnecessarily.

## Important Project Constraints

- Single society only.
- Multiple Admins with equal permissions.
- Owner-only Member Portal.
- English and Gujarati.
- Firebase Firestore.
- Category-based monthly maintenance.
- Automatic monthly billing.
- Manual Admin payment entry.
- Manual bill allocation.
- Advance payments.
- Configurable late penalties.
- Detailed expense management.
- Other income and special charges.
- Immutable financial ledger.
- Audit history.
- Automatic PDF receipts.
- Real-time dashboards.
- Professional SaaS UI.
- PWA support.

## Financial Safety

Financial correctness is more important than development speed.

Never directly edit posted financial records.

Never use JavaScript floating-point values as authoritative money.

Never perform authoritative accounting calculations exclusively in the browser.

Never treat a successful UI interaction as proof of a committed financial transaction.

## Code Quality

Use:

- Strict TypeScript
- Reusable components
- Feature-based architecture
- Server-side validation
- Typed Firebase models
- Explicit error handling
- Automated testing

Avoid oversized files, duplicated business logic, and unnecessary abstractions.

## Session Completion

Before ending a development session:

1. Summarize completed work.
2. List files changed.
3. State tests executed and results.
4. Identify unresolved issues.
5. Update `MEMORY.md`.
6. Update implementation progress.

Never claim a feature is production-ready without verification.