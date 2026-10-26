# MEMORY.md — Project Context and Development Memory

## Project Name

Society Maintenance & Expense Management System

## Current Status

Planning completed.

Core product requirements finalized.

Development implementation not yet started.

PRD Version: 1.0

## Project Purpose

Build a professional, bilingual, mobile-first application for managing the maintenance and financial records of one residential society.

## Confirmed Product Decisions

### Scope

- Single society only.
- No multi-society SaaS functionality.
- Responsive web application.
- Installable PWA.
- Online-first operation.

### Roles

- Multiple Admins.
- All Admins have equal management permissions.
- Any Admin can create or disable another Admin.
- At least one active Admin must always remain.
- Flat owners have Member Portal access.
- No separate tenant accounts.

### Member Access

- Members see only their own flats.
- Members cannot see society-wide financial reports.
- Members can view maintenance, dues, advances, payments, and receipts.
- Members can edit permitted profile details.
- Mobile number changes require verification.
- One owner can have multiple flats.

### Authentication

- Mobile number + password login.
- Secure Firebase Authentication integration.
- Persistent authenticated sessions.
- Role-based access control.

### Society Structure

- Flexible blocks/wings.
- Admin can enable or disable wings.
- Multiple flat categories.
- Category-based maintenance rates.
- Manual flat creation and Excel import.

### Maintenance

- Monthly billing only.
- Automatic bill generation.
- Admin-configurable billing day.
- Admin-configurable due date.
- Maintenance based on flat category.
- Historical bills preserve original rates.
- Duplicate bills prohibited.

### Payments

- Manual Admin payment entry only.
- No payment gateway.
- No member payment submission.
- Admin selects which bills receive payment.
- Partial payments supported.
- Advance payments supported.
- Advance credit application requires Admin selection.
- PDF receipts generated for confirmed payments.

### Penalties

- Admin-configurable.
- Can be enabled or disabled.
- Fixed or percentage-based.
- Grace period supported.
- Duplicate penalties prohibited.

### Extra Charges

- One-time special charges.
- Can target all flats, selected wings, or selected flats.
- Separate from monthly maintenance.

### Financial Management

- Maintenance income.
- Other income categories.
- Detailed expense tracking.
- Optional expense attachments.
- Combined cash and bank balance.
- Opening cash and bank values entered separately.
- Previous pending dues supported.
- Financial corrections use reversals.
- Complete audit history.

### Reports

- Advanced analytics.
- Financial charts.
- Flat-wise outstanding dues.
- Category-wise expenses.
- Indian financial year: April–March.
- Excel and PDF reports.
- Manual Excel export backup.

### Member Dashboard

- Detailed dashboard.
- Maintenance timeline.
- Paid/unpaid status.
- Payment history.
- Advance balances.
- Extra charges.
- Penalties.
- PDF receipts.

### Notices

- Basic notice board.
- Admin publishes notices.
- Members view published notices.
- In-app maintenance reminders.
- No WhatsApp, SMS, or email reminders.

### Design

- Professional SaaS UI.
- White/light-grey background.
- Blue accent.
- Clean cards.
- Responsive charts.
- Mobile-first.
- English and Gujarati.
- Smooth, subtle animations.

### Setup

- Initial setup wizard.
- Society information.
- Blocks and flats.
- Member import.
- Opening balances.
- Billing configuration.
- Review and activation.

### Data

- Firebase Cloud Firestore.
- Real-time dashboard updates.
- Secure Cloud Functions for financial writes.
- Immutable ledger.
- Audit logs.
- Firebase Cloud Storage for files.

## Important Accounting Decisions

1. Financial amounts use integer paise.
2. Posted financial transactions are immutable.
3. Corrections use reversing entries.
4. Advance payments increase available funds when received.
5. Applying advance credit does not increase funds again.
6. Opening dues are not opening cash.
7. Admins manually allocate payments to bills.
8. Advance credits are not automatically applied to future bills.
9. Monthly billing must be idempotent.
10. Financial summaries must reconcile with the ledger.

## Explicitly Excluded Features

- Multi-society support
- Tenant portal
- Online payment gateway
- Member payment requests
- WhatsApp reminders
- SMS reminders
- Email reminders
- Complaint management
- Visitor management
- Parking management
- Facility booking
- Recurring expense automation
- Separate cash/bank account ledgers
- Offline financial posting
- Automatic daily database backup

## Current Implementation Progress

### Completed

- [x] Product requirements finalized
- [x] Core architecture selected
- [x] Technology stack selected
- [x] Initial PRD prepared
- [x] Initialize Next.js project (Next.js 16, React 19, TypeScript strict)
- [x] Build design system (Tailwind CSS v4 with professional SaaS palette, shadcn/ui components)
- [x] Implement localization (next-intl bilingual routing, en.json, gu.json, LanguageSwitcher)
- [x] Configure Firebase (Client SDK & Admin SDK singletons, .env.example)
- [x] Configure PWA (manifest.json, icon.svg)
- [x] Establish testing framework (Vitest, currency math tests, i18n parity tests)
- [x] Implement authentication (Mobile + Password identity mapping, custom claims, RBAC route middleware, Admin safeguards)
- [x] Build setup wizard (6-step guided onboarding, Excel flat/member import, opening balances)
- [x] Implement financial ledger (Integer paise engine, immutable entries, compensating reversals, idempotency, audit trail, reconciliation engine)
- [x] Implement maintenance billing (Deterministic billing, rate snapshots, scheduled jobs, late penalties, special charges)
- [x] Implement payments (Admin entry, multi-bill allocation, advance management, PDF receipts)
- [x] Implement income and expenses (Categories, entry, ledger integration, compensating reversals, attachments)

### Pending

- [ ] Build Admin Portal
- [ ] Build Member Portal
- [ ] Implement reports (14 financial reports, FY April-March filters, Excel/PDF exports)
- [ ] Implement notices & in-app reminders
- [ ] Complete comprehensive security and financial reconciliation testing
- [ ] Deploy production application

## Development Session Notes

### Session 8 — Phase 8: Dashboards & Portals
Date: 2026-10-26

Objective: Implement real-time Admin and Member dashboards with financial KPI cards, Recharts visualizations, interactive billing triggers, and multi-flat member portal with timeline and receipts.

Completed:
- Built Admin Dashboard API (`/api/dashboard/admin`) aggregating real-time KPI metrics (available balance, total collected, outstanding dues, total expenses, active flats, member count), 6-month cash flow trends, category expense distribution, and recent payment feeds.
- Built Member Dashboard API (`/api/dashboard/member`) with multi-flat switcher support and personal financial metrics (outstanding dues, advance balance, timeline, payments, special charges).
- Created shared navigation shell component (`src/components/layout/AppNavbar.tsx`) featuring bilingual switcher and auth session info.
- Built interactive Admin Dashboard (`/[locale]/admin/dashboard`) with 6 KPI cards, Recharts area/bar charts, and manual billing run trigger.
- Built interactive Member Dashboard (`/[locale]/member/dashboard`) with multi-flat switcher and tabbed views for bills timeline, payment receipts, and special charges.
- Updated homepage (`/[locale]/page.tsx`) with direct links to Admin and Member dashboards.
- Verified TypeScript compilation and static page generation for all routes.

Files Changed:
- `src/app/api/dashboard/admin/route.ts`
- `src/app/api/dashboard/member/route.ts`
- `src/components/layout/AppNavbar.tsx`
- `src/app/[locale]/admin/dashboard/page.tsx`
- `src/app/[locale]/member/dashboard/page.tsx`
- `src/app/[locale]/page.tsx`
- `docs/IMPLEMENTATION_PLAN.md`, `docs/CHANGELOG.md`, `MEMORY.md`

Tests Executed:
- `npm run test`: 21 test files, 70 tests passed.
- `npm run build`: Production build succeeded with 41 routes.

Issues: None.

Next Steps: Begin Phase 9 — Reports & Excel/PDF Exports (Indian Financial Year filters, Maintenance collection, category expenses, flat dues, and Excel/PDF generators).

### Session 7 — Phase 7: Society Income & Expenses
Date: 2026-10-26

Objective: Implement income and expense category management, authoritative posting with synchronous ledger updates, compensating reversal workflows, and bill/invoice file uploads.

Completed:
- Defined comprehensive financial models in `src/types/incomeExpense.ts` (`FinanceCategory`, `IncomeRecord`, `ExpenseRecord`).
- Built category service in `src/lib/finance/categories.ts` with auto-initialization for standard default categories (Parking, Donations, Bank Interest, Hall Booking; Security Salary, Cleaning, Electricity, Water, Lift, Repairs, etc.) and custom category creation.
- Built authoritative society other income service in `src/lib/finance/income.ts`:
  - `postIncome`: Registers income document, posts immutable `RECEIPT` ledger entry, and increases available balance.
  - `reverseIncome`: Validates posted status, posts compensating `REVERSAL` ledger entry, and reduces available balance.
- Built authoritative society expense service in `src/lib/finance/expenses.ts`:
  - `postExpense`: Registers expense document, posts immutable `PAYMENT` ledger entry (negative signed amount), decreases available cash balance, and increases total expenses.
  - `reverseExpense`: Validates posted status, posts compensating `REVERSAL` ledger entry (positive signed amount), and restores available cash balance and total expenses.
- Built file upload route (`/api/uploads`) with strict MIME type whitelist (JPG, PNG, WEBP, PDF) and 5MB size limit.
- Built API route handlers: `/api/finance/categories`, `/api/finance/income`, `/api/finance/income/reverse`, `/api/finance/expenses`, `/api/finance/expenses/reverse`, `/api/uploads`.
- Updated message dictionaries `en.json` and `gu.json` with 100% key parity for income and expenses modules.
- Added comprehensive unit tests for categories, income, expenses, and reversal guards (70/70 tests passing).

Files Changed:
- `src/types/incomeExpense.ts`
- `src/lib/finance/categories.ts`, `src/lib/finance/categories.test.ts`
- `src/lib/finance/income.ts`, `src/lib/finance/income.test.ts`
- `src/lib/finance/expenses.ts`, `src/lib/finance/expenses.test.ts`
- `src/app/api/finance/categories/route.ts`
- `src/app/api/finance/income/route.ts`, `src/app/api/finance/income/reverse/route.ts`
- `src/app/api/finance/expenses/route.ts`, `src/app/api/finance/expenses/reverse/route.ts`
- `src/app/api/uploads/route.ts`
- `src/messages/en.json`, `src/messages/gu.json`
- `docs/IMPLEMENTATION_PLAN.md`, `docs/CHANGELOG.md`, `MEMORY.md`

Tests Executed:
- `npm run test`: 21 test files, 70 tests passed.
- `npm run build`: Production build succeeded with 35 routes.

Issues: None.

Next Steps: Begin Phase 8 — Dashboards & Portals (Real-time Admin Dashboard, Member Dashboard, and responsive analytics components).

### Session 6 — Phase 6: Maintenance Payments, Advances & Receipts
Date: 2026-10-26

Objective: Implement authoritative payment recording with multi-bill allocations, advance maintenance credits, sequential receipt numbering, compensating reversals, and bilingual printable PDF receipts.

Completed:
- Defined comprehensive payment models in `src/types/payment.ts` (`PaymentRecord`, `PaymentAllocationRecord`, `AdvanceCreditRecord`, `AdvanceApplicationRecord`, `ReceiptRecord`).
- Built atomic sequential receipt number generator in `src/lib/payments/receipts.ts` ensuring collision-free yearly receipt numbers (`REC-{YYYY}-{00001}`).
- Built authoritative payment service in `src/lib/payments/service.ts`:
  - `postPayment`: Runs in transaction, validates allocations against bill balances, routes excess payments to `advance_credits`, updates target bills to `PARTIAL` or `PAID`, posts exact `RECEIPT` ledger inflow, and issues receipt.
  - `applyAdvanceCredit`: Manually applies advance credits to target bills/charges without creating duplicate cash receipts.
  - `reversePayment`: Validates consumed advance credits, restores target bill/charge balances, marks receipt `CANCELLED`, and posts compensating `REVERSAL` ledger entry.
- Built Indian currency number to words utility (`src/lib/formatting/words.ts`) in English and Gujarati.
- Built A4 printable receipt view (`/[locale]/receipts/[receiptNumber]`) and API endpoint `/api/receipts/[receiptNumber]` with IDOR member protection.
- Built API route handlers: `/api/payments`, `/api/payments/advances`, `/api/payments/advances/apply`, `/api/payments/reverse`.
- Added unit tests for sequential receipt numbers, payment allocations, advance applications, and reversal guards (66/66 tests passing).

Files Changed:
- `src/types/payment.ts`
- `src/lib/payments/receipts.ts`, `src/lib/payments/receipts.test.ts`
- `src/lib/payments/service.ts`, `src/lib/payments/service.test.ts`
- `src/lib/formatting/words.ts`, `src/lib/formatting/words.test.ts`
- `src/app/api/payments/route.ts`, `src/app/api/payments/reverse/route.ts`
- `src/app/api/payments/advances/route.ts`, `src/app/api/payments/advances/apply/route.ts`
- `src/app/api/receipts/[receiptNumber]/route.ts`
- `src/app/[locale]/receipts/[receiptNumber]/page.tsx`
- `src/messages/en.json`, `src/messages/gu.json`
- `docs/IMPLEMENTATION_PLAN.md`, `docs/CHANGELOG.md`, `MEMORY.md`

Tests Executed:
- `npm run test`: 18 test files, 66 tests passed.
- `npm run build`: Production build succeeded with 29 routes.

Issues: None.

Next Steps: Begin Phase 7 — Society Income & Expenses (Income categories, expense tracking, optional receipt/invoice attachments, and compensating reversal workflows).

### Session 5 — Phase 5: Maintenance Billing Engine
Date: 2026-10-26

Objective: Implement deterministic monthly maintenance billing, category rate history, Asia/Kolkata date calculations, configurable late penalties, and special charges.

Completed:
- Defined comprehensive billing data models in `src/types/billing.ts` (`MaintenanceBill`, `BillingJob`, `MaintenanceRate`, `LatePenaltyAssessment`, `SpecialCharge`, `SpecialChargeAssessment`, `SpecialChargePreviewResult`).
- Built Asia/Kolkata calendar utility in `src/lib/billing/dates.ts` handling month bounds, shorter months (Feb 28/29), due date rollover across month/year boundaries, and grace period calculations.
- Built rate history service in `src/lib/billing/rates.ts` guaranteeing historical rate immutability (historical bills are never recalculated when category rates change).
- Built deterministic monthly bill generation engine in `src/lib/billing/generator.ts` with unique billing keys (`BILL_{flatId}_{billingPeriod}`), idempotent reruns (skipping existing bills), rate snapshots, and job history tracking (`billing_jobs`).
- Built configurable late penalty assessment engine in `src/lib/billing/penalties.ts` supporting fixed or percentage calculations, grace period enforcement, bill balance/status updates, and duplicate penalty prevention (`PENALTY_{billId}_{period}`).
- Built special charges engine in `src/lib/billing/charges.ts` supporting targeting scopes ('ALL', 'BLOCK', 'FLAT'), impact preview, individual flat assessments, and safe cancellation guards.
- Built API route handlers: `/api/billing/generate`, `/api/billing/bills` (with IDOR protection for members), `/api/billing/jobs`, `/api/billing/rates`, `/api/billing/penalties`, `/api/billing/special-charges`, `/api/billing/special-charges/preview`, `/api/billing/special-charges/cancel`.
- Added server auth helper `src/lib/auth/server.ts` for authenticated user and admin role verification.
- Updated `src/messages/en.json` and `src/messages/gu.json` with 100% key parity for billing, penalties, and special charges.
- Added comprehensive unit tests for dates, rates, generator idempotency, penalty assessments, and special charges (59/59 tests passing).

Files Changed:
- `src/types/billing.ts`
- `src/lib/billing/dates.ts`, `src/lib/billing/dates.test.ts`
- `src/lib/billing/rates.ts`, `src/lib/billing/rates.test.ts`
- `src/lib/billing/generator.ts`, `src/lib/billing/generator.test.ts`
- `src/lib/billing/penalties.ts`, `src/lib/billing/penalties.test.ts`
- `src/lib/billing/charges.ts`, `src/lib/billing/charges.test.ts`
- `src/lib/formatting/currency.ts`, `src/lib/formatting/currency.test.ts`
- `src/lib/auth/server.ts`
- `src/app/api/billing/generate/route.ts`, `src/app/api/billing/bills/route.ts`, `src/app/api/billing/jobs/route.ts`
- `src/app/api/billing/rates/route.ts`, `src/app/api/billing/penalties/route.ts`
- `src/app/api/billing/special-charges/route.ts`, `src/app/api/billing/special-charges/preview/route.ts`, `src/app/api/billing/special-charges/cancel/route.ts`
- `src/messages/en.json`, `src/messages/gu.json`
- `docs/IMPLEMENTATION_PLAN.md`, `docs/CHANGELOG.md`, `MEMORY.md`

Tests Executed:
- `npm run test`: 15 test files, 59 tests passed.
- `npm run build`: Production build succeeded with 25 routes.

Issues: None.

Next Steps: Begin Phase 6 — Payments (Payment recording modal, multi-bill manual allocation, partial payments, advance credits & application, payment reversals, sequential receipt numbering).

### Session 4 — Phase 4: Financial Foundation & Ledger
Date: 2026-10-26

Objective: Implement the immutable financial ledger, transaction-bound idempotency checks, compensating reversals, audit logging, and reconciliation engine.

Completed:
- Defined comprehensive financial models in `src/types/finance.ts` (`LedgerEntry`, `IdempotencyRecord`, `AuditLogEntry`, `FinancialSummary`, `ReconciliationReport`).
- Built core ledger service in `src/lib/finance/ledger.ts`:
  - `postLedgerEntryInTransaction` with strict integer paise math and synchronous summary projection updates.
  - `postReversalEntryInTransaction` enforcing reversal idempotency (preventing duplicate reversals or reversing reversal entries).
- Built idempotency manager in `src/lib/finance/idempotency.ts` preventing duplicate payment or financial executions.
- Built audit logging utility in `src/lib/finance/audit.ts` capturing actor, action, previous/new value snapshots, and timestamps.
- Implemented authoritative reconciliation engine (`runFinancialReconciliation`) and automated ledger-based summary repair (`repairFinancialSummaryFromLedger`) in `src/lib/finance/reconciliation.ts`.
- Created admin API route `/api/finance/reconciliation` for on-demand audits and ledger repairs.
- Added comprehensive unit tests for ledger mutations, compensating reversals, idempotency checks, and reconciliation discrepancy detection (39/39 tests passing).

Files Changed:
- `src/types/finance.ts`, `src/lib/finance/ledger.ts`, `src/lib/finance/ledger.test.ts`
- `src/lib/finance/idempotency.ts`, `src/lib/finance/idempotency.test.ts`
- `src/lib/finance/audit.ts`
- `src/lib/finance/reconciliation.ts`, `src/lib/finance/reconciliation.test.ts`
- `src/app/api/finance/reconciliation/route.ts`
- `docs/IMPLEMENTATION_PLAN.md`, `docs/CHANGELOG.md`, `memory.md`

Tests Executed:
- `npm run test`: 10 test files, 39 tests passed.
- `npm run build`: Production build succeeded with 17 static routes and dynamic API endpoints.

Issues: None.

Next Steps: Begin Phase 5 — Maintenance Billing (Maintenance rate history, deterministic monthly billing, scheduled jobs, late penalties, special charges).

### Session 3 — Phase 3: Society Setup & Flat Management
Date: 2026-10-26

Objective: Implement the 6-step guided setup wizard, Excel template generator & import parser, atomic setup execution engine, and opening financial records initialization.

Completed:
- Created society models and TypeScript definitions in `src/types/society.ts` (`SocietyConfig`, `Block`, `MaintenanceCategory`, `FlatRecord`, `ExcelImportRow`).
- Implemented Excel template generator (`generateFlatImportTemplate`) and file parser (`parseFlatImportFile`) using `xlsx` with row-level validation for duplicates, missing fields, category matches, and invalid mobile numbers.
- Built atomic society setup execution service (`executeSocietySetup`) in `src/lib/society/service.ts`, enforcing setup idempotency and creating config, blocks, categories, initial rates, flats, ownerships, baseline opening dues bills, opening ledger entry, and financial summaries.
- Implemented API Route Handlers: `/api/flats/template`, `/api/flats/import-preview`, `/api/society/config`, `/api/society/setup`.
- Built 6-step guided Setup Wizard (`src/app/[locale]/setup/page.tsx`) with real-time balance calculations, step-by-step validation, and activation review.
- Added automated unit tests for Excel template generation, parser error reporting, and setup idempotency guard (29/29 tests passing).

Files Changed:
- `src/types/society.ts`, `src/lib/society/excel.ts`, `src/lib/society/excel.test.ts`
- `src/lib/society/service.ts`, `src/lib/society/service.test.ts`
- `src/app/api/flats/template/route.ts`, `src/app/api/flats/import-preview/route.ts`
- `src/app/api/society/config/route.ts`, `src/app/api/society/setup/route.ts`
- `src/app/[locale]/setup/page.tsx`
- `docs/IMPLEMENTATION_PLAN.md`, `docs/CHANGELOG.md`, `memory.md`

Tests Executed:
- `npm run test`: 7 test files, 29 tests passed.
- `npm run build`: Production build succeeded with 16 pre-rendered routes and dynamic API endpoints.

Issues: None.

Next Steps: Begin Phase 4 — Financial Foundation & Ledger (Paise math utilities, immutable ledger model, transaction service, idempotency key checks, audit logging, and financial summaries).

### Session 2 — Phase 2: Authentication & Authorization
Date: 2026-10-26

Objective: Implement mobile number + password login, secure server-only identity mapping, custom claims, RBAC route protection, Admin safeguards, and bilingual UI.

Completed:
- Implemented mobile number E.164 normalization (`normalizeMobileToE164`) supporting Indian and international formats.
- Built server-only `auth_mappings` collection connecting mobile numbers with Firebase Authentication identities.
- Implemented server-side auth service (`createUserWithMobile`, `verifyMobileCredentials`, `disableAdminAccount`, `adminResetMemberPassword`).
- Enforced Admin safeguards: Admin self-disable prevention and last active Admin protection.
- Built API Route Handlers: `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`.
- Implemented Next.js route middleware guarding `/admin/*` and `/member/*` with role enforcement and login redirects.
- Built bilingual SaaS Login page (`/[locale]/(auth)/login`) with react-hook-form, zod validation, password visibility toggle, and error alerts.
- Built `AuthProvider` context and client hook (`useAuth`).
- Created initial Administrator provisioning CLI script (`scripts/bootstrap-admin.ts` / `npm run bootstrap:admin`).
- Added unit tests for phone normalization, validation schemas, and admin self-disable/last-admin safeguards (24/24 tests passing).

Files Changed:
- `src/types/auth.ts`, `src/lib/auth/phone.ts`, `src/lib/auth/phone.test.ts`
- `src/lib/auth/validation.ts`, `src/lib/auth/validation.test.ts`
- `src/lib/auth/service.ts`, `src/lib/auth/service.test.ts`
- `src/app/api/auth/login/route.ts`, `src/app/api/auth/logout/route.ts`, `src/app/api/auth/me/route.ts`
- `src/middleware.ts`, `src/contexts/AuthContext.tsx`, `src/app/[locale]/layout.tsx`
- `src/app/[locale]/(auth)/login/page.tsx`, `scripts/bootstrap-admin.ts`, `package.json`
- `docs/IMPLEMENTATION_PLAN.md`, `docs/CHANGELOG.md`, `memory.md`

Tests Executed:
- `npm run test`: 5 test files, 24 tests passed.
- `npm run build`: Production build succeeded with dynamic API routes and static `/login` pages for `/en` and `/gu`.

Issues: None.

Next Steps: Begin Phase 3 — Society Setup (6-step setup wizard, flat & wing models, Excel import parser, opening balances).

### Session 1 — Phase 1: Project Foundation & Architecture
Date: 2026-10-26

Objective: Initialize Next.js 16, TypeScript, Tailwind CSS, shadcn/ui, Firebase client/admin singletons, next-intl English/Gujarati localization, PWA configuration, and automated test suite.

Completed:
- Analyzed all PRD and architectural documentation; resolved backend transport and auth mapping policies.
- Initialized Next.js project with App Router, strict TypeScript, and Tailwind CSS v4.
- Calibrated SaaS design palette (Primary: #2563EB, Background: #F8FAFC, Surface: #FFFFFF, Border: #E2E8F0) in `src/app/globals.css`.
- Installed and configured 13 core shadcn/ui components (button, card, input, dialog, select, table, badge, tabs, sonner, dropdown-menu, avatar, separator, label, checkbox).
- Configured `next-intl` with locale prefix routing (`/[locale]`), middleware, message dictionaries (`en.json`, `gu.json`), and interactive `LanguageSwitcher`.
- Configured Firebase Client SDK (`src/lib/firebase/client.ts`) and Firebase Admin SDK (`src/lib/firebase/admin.ts`).
- Created PWA `manifest.json` and SVG application icon.
- Implemented integer paise currency utilities (`src/lib/formatting/currency.ts`).
- Configured Vitest test runner; wrote and executed unit tests for currency math and 100% key parity between English and Gujarati message bundles.

Files Changed:
- `package.json`, `package-lock.json`, `tsconfig.json`, `next.config.ts`, `vitest.config.mts`
- `src/middleware.ts`, `src/i18n/routing.ts`, `src/i18n/request.ts`
- `src/messages/en.json`, `src/messages/gu.json`
- `src/app/globals.css`, `src/app/[locale]/layout.tsx`, `src/app/[locale]/page.tsx`
- `src/components/shared/LanguageSwitcher.tsx`, `src/components/ui/*`
- `src/lib/firebase/config.ts`, `src/lib/firebase/client.ts`, `src/lib/firebase/admin.ts`
- `src/lib/formatting/currency.ts`, `src/lib/formatting/currency.test.ts`
- `src/test/setup.ts`, `src/test/i18n.test.ts`
- `public/manifest.json`, `public/icons/icon.svg`, `.env.example`
- `docs/IMPLEMENTATION_PLAN.md`, `docs/CHANGELOG.md`, `memory.md`

Tests Executed:
- `npm run test`: 2 test files, 8 tests passed (currency math, i18n parity).
- `npm run build`: Production build succeeded with static page generation for `/en` and `/gu`.
- Verified HTTP endpoints `http://localhost:3000/` and `/gu` rendering clean localized content.

Issues: None. All foundation requirements verified.

Next Steps: Begin Phase 2 — Authentication (Mobile + password identity mapping, custom claims, RBAC middleware, and Admin/Member session management).

## Memory Maintenance Rules

- Keep this file concise.
- Record actual progress, not planned progress.
- Never mark incomplete tasks complete.
- Preserve finalized product decisions.
- Do not store secrets or passwords.
- Do not copy entire source files into memory.
- Link to detailed documentation where appropriate.
- Update after significant milestones.