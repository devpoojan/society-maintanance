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

### Development Status
Phase 1 (Foundation), Phase 2 (Authentication) & Phase 3 (Society Setup) completed and verified. 29 automated unit tests passing across 7 test suites. Next.js production build passing with 16 pre-rendered static routes and dynamic API endpoints.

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