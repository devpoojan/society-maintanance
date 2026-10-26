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

### Pending

- [ ] Build Admin Portal
- [ ] Build Member Portal
- [ ] Implement financial ledger (Integer paise engine, immutable entries, reversals)
- [ ] Implement maintenance billing (Deterministic billing, scheduled jobs, late penalties)
- [ ] Implement payments (Admin entry, multi-bill allocation, advance management)
- [ ] Implement income and expenses
- [ ] Implement reports (14 financial reports, FY April-March filters, Excel/PDF exports)
- [ ] Implement PDF receipts (A4 bilingual PDF rendering)
- [ ] Implement notices & in-app reminders
- [ ] Complete comprehensive security and financial reconciliation testing
- [ ] Deploy production application

## Development Session Notes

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