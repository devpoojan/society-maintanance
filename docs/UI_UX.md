# UI_UX.md — Design System

## Design Direction

Professional SaaS financial management interface.

The design should feel:

- Modern
- Clean
- Reliable
- Organized
- Premium
- Easy to use

Avoid excessive visual effects.

## Color Palette

Primary: #2563EB

Background: #F8FAFC

Surface: #FFFFFF

Main Text: #0F172A

Secondary Text: #64748B

Border: #E2E8F0

Success: #16A34A

Warning: #D97706

Error: #DC2626

## Typography

Use a modern sans-serif font for English.

Use a readable Gujarati-compatible font for Gujarati.

Maintain proper line heights and consistent spacing.

## Layout

### Desktop

- Sidebar navigation
- Header
- Main content area
- Dashboard cards
- Charts
- Data tables

### Mobile

- Compact header
- Touch-friendly navigation
- Responsive cards
- Mobile-friendly tables
- Bottom navigation where useful
- Simplified charts

## Dashboard Cards

Each card should contain:

- Clear label
- Primary metric
- Optional supporting text
- Optional icon

Do not overcrowd cards.

## Tables

Provide:

- Search
- Sorting
- Filters
- Pagination
- Clear status indicators
- Responsive layouts

## Forms

Use:

- Clear labels
- Inline validation
- Required field indicators
- Helpful error messages
- Confirmation for sensitive actions

## Financial Actions

Payment confirmation must show:

- Flat
- Owner
- Payment amount
- Selected allocations
- Payment mode
- Remaining balance

Require confirmation before posting.

## Localization

All interface strings must use translation keys.

Do not hardcode English text into reusable components.

Support English and Gujarati consistently.

## Accessibility

- Keyboard navigation
- Visible focus states
- Sufficient color contrast
- Accessible form labels
- Meaningful error messages
- Touch-friendly controls

## Animation

Use subtle transitions.

Avoid unnecessary animated backgrounds, large motion effects, and distracting interactions.

## PWA

Provide an app-like experience on mobile.

Use safe caching policies.

Do not expose private financial data through public caches.