# AGENTS.md — AI Development Instructions

## Project Identity

Project: Society Maintenance & Expense Management System

Application Type: Single-society, bilingual, mobile-first Progressive Web App.

Primary Purpose: Manage residential society maintenance billing, payments, advances, income, expenses, financial reporting, and member access.

## Mandatory Reading Order

Before implementing a feature or making architectural changes, read:

1. `MEMORY.md`
2. `docs/PRD.md`
3. `docs/ARCHITECTURE.md`
4. `docs/DATABASE_SCHEMA.md`
5. `docs/ACCOUNTING_RULES.md`
6. `docs/SECURITY.md`
7. `docs/DECISIONS.md`
8. `docs/IMPLEMENTATION_PLAN.md`

Read additional feature-specific documentation when relevant.

If a referenced file is missing, report it rather than assuming its contents.

## Core Development Principles

1. Build a real production-oriented application, not a static prototype.
2. Follow finalized requirements strictly.
3. Do not invent additional product features.
4. Prioritize financial accuracy and data security.
5. Use modular, maintainable TypeScript.
6. Keep business logic separate from UI components.
7. Validate all financial operations server-side.
8. Never trust client-submitted financial totals.
9. Use integer paise for money.
10. Use immutable financial ledger entries.
11. Use reversals for posted transaction corrections.
12. Support English and Gujarati throughout the interface.
13. Design mobile-first.
14. Avoid unnecessary dependencies.
15. Do not silently change finalized decisions.

## Technology Stack

- Next.js
- React
- TypeScript
- Tailwind CSS
- shadcn/ui
- Firebase Authentication
- Cloud Firestore
- Firebase Cloud Functions
- Cloud Scheduler
- Firebase Cloud Storage
- next-intl
- Recharts
- React Hook Form
- Zod

Use compatible stable versions.

## Architecture Rules

- Frontend components must not contain authoritative accounting logic.
- All financial writes must pass through trusted backend services.
- Firestore Security Rules must deny unauthorized writes.
- Use transactions for financial operations.
- Use idempotency keys for payment posting and scheduled jobs.
- Maintain an immutable audit trail.
- Store financial amounts as integer paise.
- Use Asia/Kolkata for society billing calendar calculations.
- Use canonical timestamps in the database.

## Authentication Rules

- Members log in using mobile number and password.
- Firebase Authentication does not natively support this combination.
- Implement a secure mobile-to-authentication-identity mapping.
- Never store plaintext passwords.
- Never expose internal authentication mappings.
- One member may own multiple flats.
- Admins have equal management permissions.
- Prevent disabling the final active Admin.

## Financial Rules

- Monthly maintenance is category-based.
- Bills are generated automatically.
- Admins manually record payments.
- Admins manually select payment allocations.
- Partial payments are supported.
- Advance payments are supported.
- Advance credit application requires Admin selection.
- Advance credit application must not create duplicate income.
- Late penalties are configurable.
- Special charges are supported.
- Posted financial records are corrected through reversals.
- PDF receipts are generated for confirmed payments.

## UI Rules

- Professional SaaS appearance.
- White/light-grey surfaces.
- Blue primary accent.
- Clean spacing and typography.
- Responsive layouts.
- Accessible components.
- Subtle animations.
- Complete English and Gujarati localization.
- No unnecessary visual clutter.

## Workflow Rules

Before implementing a feature:

1. Read the relevant documentation.
2. Inspect existing code.
3. Identify affected database entities.
4. Identify security requirements.
5. Identify financial side effects.
6. Create a short implementation plan.
7. Implement the feature.
8. Add tests.
9. Run validation.
10. Update documentation if required.

## Definition of Done

A feature is complete only when:

- It matches the PRD.
- It works with real Firebase data.
- Authorization is enforced.
- Validation is implemented.
- Loading and error states are handled.
- English and Gujarati UI strings exist.
- Relevant tests pass.
- No financial reconciliation errors remain.
- Documentation reflects the implementation.

## Prohibited Shortcuts

Never:

- Use mock financial data in production workflows.
- Store passwords in Firestore.
- Allow members to access other flats.
- Directly overwrite posted financial transactions.
- Use floating-point arithmetic for stored money.
- Generate duplicate bills.
- Count advance credit application as new cash income.
- Bypass authorization for convenience.
- Mark untested financial functionality complete.
- Delete historical financial records to fix accounting problems.

## Documentation Maintenance

After significant development work:

- Update `MEMORY.md` with important project progress.
- Update `docs/DECISIONS.md` for new approved decisions.
- Update `docs/CHANGELOG.md` for completed changes.
- Update `docs/IMPLEMENTATION_PLAN.md` with progress.

Do not claim tests passed unless they were actually executed.

## Conflict Resolution

When instructions conflict:

1. Explicit latest user decisions take priority.
2. Approved entries in `docs/DECISIONS.md`.
3. `docs/PRD.md`.
4. Other project documentation.
5. Existing implementation.

Security and financial integrity constraints must not be silently bypassed.

If a conflict affects accounting correctness or access control, request clarification before implementing the conflicting behavior.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
