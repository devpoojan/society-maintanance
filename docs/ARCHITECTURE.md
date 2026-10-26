# ARCHITECTURE.md — Technical Architecture

## Overview

The application uses a Next.js frontend, Firebase Authentication, Cloud Firestore, Firebase Cloud Functions, and Firebase Cloud Storage.

The architecture separates presentation, authentication, business logic, and persistent financial records.

## System Layers

### Presentation Layer

Next.js and React.

Responsibilities:

- Admin interface
- Member interface
- Forms
- Dashboards
- Charts
- Localization
- PWA experience

### Authentication Layer

Firebase Authentication.

Responsibilities:

- User sessions
- Secure password authentication
- Mobile-number login adapter
- Account status verification
- Role identification

### Application Service Layer

Firebase Cloud Functions and trusted server-side services.

Responsibilities:

- Financial validation
- Payment posting
- Bill allocation
- Advance management
- Penalty calculations
- Scheduled maintenance billing
- Receipt generation
- Financial reversals
- Summary updates

### Persistence Layer

Cloud Firestore.

Responsibilities:

- Society configuration
- Flats
- Members
- Ownership relationships
- Bills
- Payments
- Financial ledger
- Income
- Expenses
- Audit logs
- Summaries

### File Storage Layer

Firebase Cloud Storage.

Responsibilities:

- Society logo
- Expense attachments
- Receipt PDFs
- Notice attachments

## Request Flow

### Read Operation

User Interface
→ Firebase Authentication
→ Firestore Security Rules
→ Authorized Firestore Query
→ UI

### Financial Write Operation

User Interface
→ Authenticated Backend Endpoint
→ Authorization Check
→ Zod Validation
→ Financial Business Logic
→ Firestore Transaction
→ Ledger and Related Records
→ Updated Summaries
→ UI Response

### Monthly Billing

Cloud Scheduler
→ Scheduled Cloud Function
→ Billing Configuration
→ Eligible Flats
→ Idempotent Bill Generation
→ Billing Job Status

## Recommended Source Structure

    src/
      app/
        [locale]/
          (auth)/
          (admin)/
          (member)/
        api/

      components/
        ui/
        layout/
        shared/
        charts/

      features/
        auth/
        society/
        flats/
        members/
        maintenance/
        payments/
        advances/
        penalties/
        charges/
        income/
        expenses/
        reports/
        notices/
        settings/

      lib/
        firebase/
        validation/
        formatting/
        permissions/
        constants/

      hooks/
      types/
      i18n/

    functions/
      src/
        auth/
        billing/
        payments/
        advances/
        penalties/
        accounting/
        receipts/
        summaries/
        audit/
        shared/

## Feature Module Pattern

Each major feature should contain:

- Components
- Schemas
- Types
- Queries
- Services
- Tests

Financial business logic belongs in trusted backend services.

## Realtime Strategy

Use Firestore listeners for:

- Dashboard summary documents
- Member financial summary
- Relevant maintenance status
- Published notices where appropriate

Avoid unbounded realtime listeners on complete transaction collections.

## Financial Summary Strategy

Maintain server-calculated summaries for frequently displayed dashboard metrics.

The immutable financial ledger remains authoritative for reconciliation.

Summary records are derived projections and must be repairable.

## Scheduled Operations

Use Asia/Kolkata for billing calendar calculations.

Scheduled functions must be idempotent.

Maintain job execution records.

Use retries and failure logging.

## File Generation

Receipt generation must be independent of financial posting.

Payment posting commits first.

Receipt generation is queued or retried safely.

A failed PDF render must never cause duplicate payment posting.

## Environment Separation

Use separate Firebase projects for:

- Development
- Production

A staging environment may be added if needed.

Never use production financial records for destructive development tests.

## Environment Variables

Maintain `.env.example` with variable names only.

Never commit real secrets.

Use Firebase Secret Manager or equivalent secure configuration for server secrets.

## Deployment

Use HTTPS.

Configure authorized Firebase domains.

Deploy Firestore rules and indexes alongside application changes.

Run security and accounting tests before production deployment.