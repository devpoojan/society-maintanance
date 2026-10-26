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

### Development Status
Phase 1 (Foundation) completed and verified. 8 automated unit tests passing. Next.js production build passing.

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