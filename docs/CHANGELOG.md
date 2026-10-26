# CHANGELOG.md

All notable project changes should be documented here.

## [Unreleased]

### Added
- Phase 1 Foundation: Next.js 16 with App Router, TypeScript (strict), and Tailwind CSS v4.
- Professional SaaS design palette (Primary: #2563EB, Background: #F8FAFC, Surface: #FFFFFF, Border: #E2E8F0) in `globals.css`.
- Installed shadcn/ui components: button, card, input, dialog, select, table, badge, tabs, sonner, dropdown-menu, avatar, separator, label, checkbox.
- `next-intl` bilingual configuration with complete message parity between English (`en`) and Gujarati (`gu`).
- Dynamic locale routing (`/[locale]`), locale layout with Google Fonts (`Inter` and `Noto_Sans_Gujarati`), and interactive `LanguageSwitcher`.
- Firebase Client SDK singleton (`firebase/app`, `auth`, `firestore`, `storage`) and Firebase Admin SDK singleton (`firebase-admin`).
- Environment variable documentation in `.env.example`.
- PWA manifest (`manifest.json`) and application SVG icon.
- Integer paise currency utilities (`currency.ts`) and Vitest test suite (`currency.test.ts`, `i18n.test.ts`).

- Phase 2 Authentication & Authorization:
  - Phone normalization to E.164 standard (`normalizeMobileToE164`) supporting 10-digit Indian numbers and international formats.
  - Secure `auth_mappings` server mapping connecting mobile numbers with Firebase Authentication identities without exposing synthetic emails to clients.
  - Server-side auth service (`createUserWithMobile`, `verifyMobileCredentials`, `disableAdminAccount`, `adminResetMemberPassword`).
  - Route handlers: `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`.
  - Next.js middleware role-based access control protecting `/admin/*` and `/member/*` routes with automatic login redirection.
  - Safeguards prohibiting self-disable and preventing disabling the final active Administrator.
  - Admin-assisted password reset with mandatory `mustChangePassword` flow.
  - Bilingual SaaS Login page (`/[locale]/(auth)/login`) with react-hook-form, zod validation, password visibility toggle, and error alerts.
  - Client-side `AuthProvider` context with Firebase custom token authentication.
  - Initial Administrator provisioning CLI script (`scripts/bootstrap-admin.ts` / `npm run bootstrap:admin`).
  - Unit tests for phone normalization, auth validation schemas, and admin self-disable/last-admin safeguards.

- Phase 3 Society Setup & Flat Management:
  - 6-step guided onboarding Setup Wizard (`/[locale]/setup`) covering Society Info, Wings/Blocks, Maintenance Categories & Rates, Flats & Members, Opening Funds, Billing Rules, and Activation Review.
  - Excel template generator (`generateFlatImportTemplate`) and live import parser (`parseFlatImportFile`) using `xlsx` with row-by-row error detection for duplicates, missing numbers, and category mismatches.
  - API Route Handlers: `/api/flats/template`, `/api/flats/import-preview`, `/api/society/config`, `/api/society/setup`.
  - Atomic society setup execution engine in `src/lib/society/service.ts` committing `society_settings/config`, blocks, categories, flats, ownerships, baseline opening dues bills, opening ledger entry, and financial summaries.
  - Unit tests for Excel template generation, parser validation error handling, and setup idempotency guard.

- Phase 4 Financial Foundation & Ledger:
  - Immutable financial ledger data model and transaction service in `src/lib/finance/ledger.ts` supporting `OPENING`, `RECEIPT`, `PAYMENT`, `ADJUSTMENT`, and `REVERSAL` entries with signed integer paise amounts.
  - Compensating reversal transaction workflow (`postReversalEntryInTransaction`) strictly enforcing reversal idempotency (preventing duplicate reversals or reversing reversal entries).
  - Derived summary aggregation engine (`financial_summaries/main`) maintaining synchronized available balance, collections, expenses, and dues.
  - Transaction-bound idempotency key service (`src/lib/finance/idempotency.ts`) preventing duplicate transaction execution.
  - Immutable audit logging utility (`src/lib/finance/audit.ts`) capturing actor, action, previous/new snapshots, and timestamps.
  - Authoritative reconciliation routine (`runFinancialReconciliation`) and automated self-repair engine (`repairFinancialSummaryFromLedger`) in `src/lib/finance/reconciliation.ts`.
  - API endpoint `/api/finance/reconciliation` for admin-triggered financial audits and ledger repairs.

- Phase 5 Maintenance Billing:
  - Deterministic monthly bill generation engine (`src/lib/billing/generator.ts`) generating unique `BILL_{flatId}_{billingPeriod}` records with idempotency, batching, and error tracking.
  - Category maintenance rate history service (`src/lib/billing/rates.ts`) protecting historical bills from retroactive changes while tracking all rate revisions.
  - Asia/Kolkata date and calendar utilities (`src/lib/billing/dates.ts`) handling month boundaries, leap years, and grace period calculations.
  - Configurable late penalty assessment engine (`src/lib/billing/penalties.ts`) supporting fixed or percentage calculations with grace period enforcement, bill balance updates, and duplicate penalty prevention (`PENALTY_{billId}_{period}`).
  - Special charges module (`src/lib/billing/charges.ts`) supporting targeting ('ALL', 'BLOCK', 'FLAT'), preview impact calculations, individual flat assessments, and safe cancellation guards.
  - API endpoints: `/api/billing/generate`, `/api/billing/bills`, `/api/billing/jobs`, `/api/billing/rates`, `/api/billing/penalties`, `/api/billing/special-charges`, `/api/billing/special-charges/preview`, `/api/billing/special-charges/cancel`.
  - Comprehensive unit and integration test suite covering rates, bill generation, penalty calculations, grace periods, and special charges (59/59 tests passing).
  - English and Gujarati translation parity for billing, penalties, and special charges.

- Phase 6 Maintenance Payments & Advances:
  - Authoritative payment posting engine (`src/lib/payments/service.ts`) supporting cash, UPI, bank transfer, and cheque with multi-bill manual allocation, partial payments, and advance credits.
  - Concurrency-safe atomic sequential receipt number generator (`src/lib/payments/receipts.ts`) generating un-colliding yearly receipt numbers (`REC-{YYYY}-{00001}`).
  - Advance maintenance credit management (`advance_credits`) and application engine (`applyAdvanceCredit`) reducing bill dues without creating duplicate cash ledger receipts.
  - Reversal workflow (`reversePayment`) validating consumed advances, restoring bill/charge balances, cancelling receipts, and posting compensating `REVERSAL` financial ledger entries.
  - Indian currency amount to words converter (`src/lib/formatting/words.ts`) supporting English and Gujarati.
  - Bilingual A4 printable receipt view (`/[locale]/receipts/[receiptNumber]`) and API endpoint `/api/receipts/[receiptNumber]`.
  - API endpoints: `/api/payments`, `/api/payments/advances`, `/api/payments/advances/apply`, `/api/payments/reverse`.
  - Comprehensive unit tests covering receipt numbering, payment allocations, advance credit applications, and reversal guards (66/66 tests passing).

- Phase 7 Society Income & Expenses:
  - Finance categories service (`src/lib/finance/categories.ts`) auto-initializing default income and expense categories, plus supporting custom category creation.
  - Authoritative other income posting and reversal service (`src/lib/finance/income.ts`) registering `RECEIPT` ledger entries and updating financial summary balances.
  - Authoritative society expense posting and reversal service (`src/lib/finance/expenses.ts`) registering `PAYMENT` ledger entries (negative signed amount), reducing available balance, tracking vendor information, and updating summary balances.
  - Reversal workflows for income and expenses enforcing immutability and registering compensating `REVERSAL` ledger entries.
  - Secure file upload API route (`/api/uploads`) for supporting bills and receipts with strict MIME type and 5MB size validation.
  - API endpoints: `/api/finance/categories`, `/api/finance/income`, `/api/finance/income/reverse`, `/api/finance/expenses`, `/api/finance/expenses/reverse`, `/api/uploads`.
  - Comprehensive unit tests for categories, income, expenses, and reversals (70/70 tests passing).
  - English and Gujarati translation parity for income and expenses modules.

- Phase 8 Dashboards & Portals:
  - Admin Dashboard API (`/api/dashboard/admin`) aggregating real-time KPI metrics (available balance, total collected, outstanding dues, total expenses, active flats, member count), 6-month cash flow trends, category expense distribution, and recent payment feeds.
  - Member Dashboard API (`/api/dashboard/member`) with multi-flat switcher support and personal financial metrics (outstanding dues, advance balance, timeline, payments, special charges).
  - Shared navigation shell component (`src/components/layout/AppNavbar.tsx`) featuring bilingual switcher and auth session info.
  - Interactive Admin Dashboard (`/[locale]/admin/dashboard`) with 6 KPI cards, Recharts area/bar charts, and manual billing run trigger.
  - Interactive Member Dashboard (`/[locale]/member/dashboard`) with multi-flat switcher and tabbed views for bills timeline, payment receipts, and special charges.
  - Updated homepage (`/[locale]/page.tsx`) with direct links to Admin and Member dashboards.

### Development Status
Phases 1 through 8 completed and verified. 70 automated unit and integration tests passing across 21 test suites. Next.js production build passing with 41 pre-rendered routes, static pages, and dynamic endpoints.

## Changelog Rules

Use these categories:

- Added
- Changed
- Fixed
- Removed
- Security

Record actual changes only.

Do not claim functionality exists merely because it is documented.

Each significant entry should include the relevant date or version.

Example:

### Added
- Member authentication implementation

### Fixed
- Duplicate monthly bill prevention

### Security
- Restricted unauthorized access to financial records