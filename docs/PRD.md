# Product Requirements Document (PRD)
# Society Maintenance & Expense Management System

**Version:** 1.0  
**Product Type:** Single-Society Financial Management Web Application  
**Platforms:** Responsive Web + Progressive Web App (PWA)  
**Languages:** English and Gujarati  
**Design:** Professional SaaS  
**Primary Database:** Firebase Cloud Firestore  
**Status:** Development-Ready Specification

---

# 1. Executive Summary

## 1.1 Product Overview

The Society Maintenance & Expense Management System is a modern, secure, mobile-first web application designed to manage the financial operations of a single residential society.

The application will replace manual spreadsheets, paper registers, and fragmented maintenance records with a centralized financial management platform.

It will provide two primary interfaces:

1. **Admin Portal:** Complete society financial administration.
2. **Member Portal:** Personal maintenance and payment information for registered flat owners.

The system will manage:

- Residential flats and ownership records
- Category-based monthly maintenance
- Automatic maintenance billing
- Maintenance payments and outstanding dues
- Advance maintenance payments
- Configurable late penalties
- Special and one-time charges
- Society income and expenses
- Opening financial balances
- Financial reports and analytics
- PDF payment receipts
- Financial audit trails
- Society notices
- Excel imports and exports

The application must prioritize reliability, accuracy, simplicity, and a professional user experience.

## 1.2 Product Objectives

The primary objectives are to:

- Reduce manual accounting work.
- Maintain accurate financial records.
- Automatically generate monthly maintenance bills.
- Provide transparent payment histories to individual owners.
- Track outstanding maintenance.
- Prevent duplicate billing and payment processing.
- Support multiple administrators.
- Provide useful financial analytics.
- Support both English and Gujarati.
- Deliver an excellent experience on mobile devices.

## 1.3 Product Scope

The application is designed for **one residential society only**.

Multi-society tenancy, subscription billing, commercial SaaS account management, and public society registration are outside the scope.

The system must nevertheless support flexible internal society structures, including societies with or without blocks or wings.

---

# 2. Technology Stack

## 2.1 Frontend

| Technology | Purpose |
|---|---|
| Next.js | Application framework |
| React | User interface |
| TypeScript | Type-safe development |
| Tailwind CSS | Styling |
| shadcn/ui | Accessible interface components |
| Lucide Icons | Iconography |
| Recharts | Financial charts |
| React Hook Form | Form management |
| Zod | Data validation |
| next-intl | English/Gujarati localization |
| PWA Manifest | Installable app experience |

Use stable, mutually compatible package versions available at implementation time.

## 2.2 Backend

| Technology | Purpose |
|---|---|
| Firebase Authentication | Account authentication |
| Cloud Firestore | Primary database |
| Firebase Cloud Functions | Secure financial operations |
| Cloud Scheduler | Monthly billing and penalty jobs |
| Firebase Cloud Storage | Receipts and attachments |
| Firebase App Check | Additional application protection |
| Firebase Hosting or compatible hosting | Deployment |

The application must use trusted server-side functions for all financially sensitive mutations.

Client-side calculations may be used for display but must not be the authority for financial records.

## 2.3 Authentication Architecture

Members will log in using their registered mobile number and password.

Firebase Authentication does not provide a native phone-number-plus-password authentication provider.

Implement a secure mobile-login adapter backed by Firebase Authentication.

Requirements:

- The user enters a mobile number and password.
- The backend securely resolves the mobile number to its authentication identity.
- Firebase Authentication verifies the password.
- Mobile numbers must be unique across active login accounts.
- One owner account may be linked to multiple flats.
- Account identity must use an immutable UID, not a mobile number.
- Mobile number changes must not change the UID.
- Never store passwords in Firestore.
- Never expose internal authentication identifiers or account mappings to other users.
- Implement login rate limiting and account enumeration protection.
- Password recovery must use a verified recovery channel or secure Admin-assisted reset process.
- A change of registered mobile number requires secure verification and account-mapping updates.

A supported implementation may use an internal Firebase email/password identity mapped to the verified mobile number. The internal identity must remain hidden from the UI.

---

# 3. User Roles and Permissions

## 3.1 Administrator

Multiple administrators are supported.

All administrators have equal permissions.

An administrator can:

- Access the complete Admin Dashboard.
- Manage society settings.
- Create, edit, and deactivate flat records.
- Manage member accounts.
- Create and disable other Admin accounts.
- Configure maintenance categories and rates.
- Record and reverse payments.
- Record advance payments.
- Create special charges.
- Manage society income and expenses.
- Manage late penalty settings.
- Generate financial reports.
- Import and export data.
- Publish society notices.
- View audit logs.

An administrator must not be able to disable their own account.

The system must prevent disabling the final active administrator.

Administrator account creation and disabling must be logged.

## 3.2 Member / Flat Owner

A member can:

- Log in using mobile number and password.
- View all flats linked to their ownership account.
- View current maintenance bills.
- View outstanding dues.
- View advance maintenance balances.
- View payment history.
- Download their payment receipts.
- View late penalties and extra charges.
- View maintenance history and charts.
- View published notices.
- Update permitted profile details.
- Change their password.
- Switch between English and Gujarati.

A member cannot:

- Record payments.
- Submit payment confirmation requests.
- Modify maintenance bills.
- Change flat categories.
- Modify maintenance rates.
- View other members' financial information.
- View society-wide income or expenses.
- Access Admin APIs or financial settings.

All access control must be enforced on the backend, not merely by hiding UI elements.

---

# 4. Initial Society Setup Wizard

The application must provide a guided first-time setup experience.

The initial administrator is provisioned securely during deployment or bootstrap.

The setup wizard must contain six steps.

## Step 1: Society Information

Fields:

- Society Name — required
- Society Address — optional
- City — optional
- State — optional
- PIN Code — optional
- Contact Number — optional
- Contact Email — optional
- Society Logo — optional

The society name and logo will appear on the application interface and PDF receipts.

## Step 2: Society Structure

Admin can enable or disable block/wing management.

If enabled:

- Create blocks or wings.
- Assign names such as A, B, C, etc.
- Create flats within blocks.

If disabled:

- Create flats directly using flat numbers.

Admin can create maintenance categories.

Examples:

- 1 BHK
- 2 BHK
- 3 BHK
- Shop
- Other

Each category contains:

- Category ID
- Category Name
- Monthly Maintenance Amount
- Active/Inactive Status
- Effective Date

## Step 3: Member Registration

Admin can:

- Add flats manually.
- Import flats using Excel.
- Add owner details.
- Assign owners to flats.
- Assign maintenance categories.
- Create member login accounts.

## Step 4: Opening Financial Records

Fields:

- Opening Date
- Opening Cash Amount
- Opening Bank Amount
- Previous Pending Maintenance Dues
- Optional opening adjustments

Although cash and bank opening amounts are entered separately, the application will maintain a single combined available balance.

Opening cash and bank amounts are summed to establish the opening balance.

Previous dues must be stored separately from available funds.

## Step 5: Billing Configuration

Fields:

- Monthly Billing Day
- Payment Due Day
- Late Penalty Enabled/Disabled
- Penalty Type
- Penalty Amount or Percentage
- Grace Period
- Penalty Application Frequency

## Step 6: Review & Activate

Display a summary of the setup configuration.

Admin confirms activation.

After activation:

- The dashboard becomes available.
- Automatic monthly billing is enabled.
- Setup configuration can be maintained through Admin Settings.
- Historical financial records must remain accurate when settings change.

Setup progress must be saved so an interrupted setup can resume.

---

# 5. Admin Dashboard

The Admin Dashboard is the primary financial overview.

## 5.1 Dashboard Metrics

Display:

1. Total Registered Flats
2. Total Active Owners
3. Current Month Maintenance Billed
4. Current Month Maintenance Collected
5. Total Outstanding Dues
6. Total Advance Balances
7. Total Other Income
8. Total Expenses
9. Current Available Balance
10. Total Overdue Flats

## 5.2 Financial Charts

Include:

- Monthly Collection Trend
- Income vs Expenses
- Category-wise Expense Distribution
- Monthly Outstanding Dues
- Maintenance Collection Performance
- Payment Mode Distribution
- Financial Year Comparison

Charts must support relevant date filters.

## 5.3 Real-Time Updates

Use Firestore real-time listeners for dashboard data.

When an Admin records a payment:

- Collection figures update.
- Outstanding dues update.
- Available balance updates.
- Relevant member information updates.

When an expense is recorded:

- Expense totals update.
- Available balance updates.

For efficiency, use server-maintained financial summaries rather than downloading the complete transaction history for every dashboard refresh.

---

# 6. Flat and Block Management

## 6.1 Flat Data

Each flat must contain:

- Flat ID
- Flat Number
- Block/Wing ID (optional)
- Maintenance Category ID
- Current Owner UID (optional)
- Active/Inactive Status
- Created At
- Updated At

A flat must have a unique identifier within the society.

When blocks are enabled, uniqueness is based on the block and flat number combination.

When blocks are disabled, the flat number must be unique across the society.

## 6.2 Flat Operations

Admins can:

- Add a flat.
- Update flat details.
- Assign a maintenance category.
- Link or unlink an owner.
- Transfer ownership.
- Deactivate a flat.
- Search and filter flats.

Flat deactivation must not delete financial history.

## 6.3 Ownership Changes

When ownership changes:

- The previous ownership association must be closed.
- The new owner association must be created.
- Historical invoices and receipts retain their original owner information.
- The new owner receives access according to the new ownership record.
- Previous owner access is removed where no other active ownership relationship exists.

Outstanding dues at the time of ownership transfer must be explicitly assigned or settled by an Admin.

The system must not silently transfer liabilities.

---

# 7. Member Management

## 7.1 Member Fields

- Member UID
- Full Name
- Mobile Number
- Email (optional)
- Linked Flats
- Account Status
- Preferred Language
- Created At
- Updated At

## 7.2 Member Account Features

Admins can:

- Create member accounts.
- Link multiple flats to one member.
- Disable or reactivate accounts.
- Change ownership associations.
- Initiate secure password resets.

Members can update:

- Full Name
- Mobile Number, after verification
- Email Address
- Password
- Preferred Language

Members cannot modify flat ownership or financial information.

Profile changes should be logged.

---

# 8. Maintenance Category Management

Maintenance amounts are determined by flat category.

Example:

| Category | Monthly Amount |
|---|---:|
| 1 BHK | ₹800 |
| 2 BHK | ₹1,200 |
| 3 BHK | ₹1,600 |
| Shop | ₹2,000 |

These amounts are illustrative.

Admins must be able to:

- Add categories.
- Rename categories.
- Change maintenance rates.
- Set effective dates.
- Deactivate unused categories.

## 8.1 Historical Rate Protection

Maintenance bills must store the actual charged amount at generation time.

Changing a category rate must not recalculate historical bills.

A new rate applies only to billing periods covered by its effective date.

Maintain a rate history for auditability.

---

# 9. Automatic Monthly Maintenance Billing

## 9.1 Billing Frequency

Only monthly billing is supported.

Quarterly, half-yearly, and annual billing are outside the scope.

## 9.2 Automatic Generation

Use a scheduled Firebase Cloud Function.

The scheduler checks the configured billing day in the **Asia/Kolkata** timezone.

The system generates maintenance bills for all eligible active flats.

Each bill contains:

- Bill ID
- Flat ID
- Owner Snapshot
- Billing Month
- Billing Year
- Maintenance Category Snapshot
- Maintenance Amount
- Due Date
- Penalty Amount
- Total Amount
- Paid Amount
- Outstanding Amount
- Payment Status
- Created At

## 9.3 Billing Rules

- One regular maintenance bill per flat per billing month.
- Duplicate generation must be prevented.
- Bills must use the correct category rate for the billing period.
- Inactive flats are excluded according to their effective deactivation date.
- Missing owner information must not cause an otherwise eligible flat to be silently skipped.
- Failed billing jobs must be logged and safely retryable.
- Admins must be able to see billing-job status and errors.
- Bill generation must be idempotent.

Use a deterministic unique billing key based on flat ID and billing month.

For billing days that do not exist in shorter months, use the last calendar day of that month.

A separate due-date calculation must correctly handle month boundaries.

---

# 10. Maintenance Payment Management

## 10.1 Payment Method

Payments are recorded manually by Admins.

Supported modes:

- Cash
- UPI
- Bank Transfer
- Cheque
- Other

There is no integrated payment gateway.

Members cannot submit payment confirmation requests.

## 10.2 Payment Entry

Admin selects a flat or owner.

The system displays:

- Outstanding bills
- Extra charges
- Penalties
- Existing advance balance
- Payment history

Admin enters:

- Payment Amount
- Payment Date
- Payment Mode
- Transaction Reference (optional)
- Notes (optional)

Admin then manually selects the bills or charges against which the payment will be allocated.

## 10.3 Manual Allocation Rules

- One payment can be allocated to multiple bills.
- Partial payments are allowed.
- Allocations cannot exceed the payment amount.
- Allocations cannot exceed the remaining balance of a bill.
- An Admin must explicitly choose how any unallocated amount is handled.
- An unallocated remainder may be recorded as advance credit.
- The system must not automatically select the oldest outstanding bills.

Example:

Payment received: ₹2,500

| Bill | Allocated |
|---|---:|
| August Maintenance | ₹1,000 |
| September Maintenance | ₹1,000 |
| October Maintenance | ₹500 |

## 10.4 Payment Confirmation

When an Admin confirms a payment:

1. Validate the payment.
2. Validate all selected allocations.
3. Create the payment record.
4. Create allocation records.
5. Update outstanding balances.
6. Update the financial ledger.
7. Update dashboard summaries.
8. Create an audit entry.
9. Queue PDF receipt generation.

Financial posting must be atomic and idempotent.

If receipt rendering fails after the payment is committed, the system must retry receipt generation without posting the payment again.

---

# 11. Advance Maintenance Payments

Admins can record advance maintenance payments.

Example:

- Advance received: ₹6,000
- Monthly maintenance: ₹1,000
- Available advance credit: ₹6,000

Advance funds are included in the society's available cash balance when received.

Advance credits remain separately identifiable as an unapplied member balance.

## 11.1 Advance Credit Rules

- Every advance receipt must have a payment record.
- Advance balances must never become negative.
- Future bills may be settled using advance credits.
- Advance applications must use explicitly selected bills.
- Do not automatically allocate advance credit to newly generated bills.
- Admins can apply advance credit to multiple bills.
- Each application must be recorded.
- Members can view their available advance balance.

## 11.2 Double-Counting Prevention

Receiving an advance increases available funds.

Applying the advance to a later bill does not increase available funds again.

The financial ledger must distinguish:

- Cash receipt
- Unapplied advance credit
- Application of credit to a receivable

For reports, distinguish cash collected from income earned or billed so that advances are not counted twice.

---

# 12. Late Penalty Management

Admins can enable or disable late penalties.

## 12.1 Penalty Configuration

Settings:

- Penalty Enabled
- Fixed Amount or Percentage
- Penalty Value
- Grace Period
- Penalty Frequency
- Effective Date

## 12.2 Penalty Types

**Fixed Amount**

Example: ₹100 late fee.

**Percentage**

Example: 2% of eligible outstanding maintenance.

## 12.3 Rules

- Penalties apply only after the configured due date and grace period.
- A disabled penalty policy creates no new penalties.
- Historical posted penalties remain unchanged unless formally reversed.
- Penalty calculations must use the applicable policy version.
- Duplicate penalty charges must be prevented.
- Each penalty must be traceable to the relevant maintenance bill.
- Members can view penalties separately from regular maintenance.

The penalty frequency must be configurable as a one-time charge or a recurring monthly charge.

Recurring penalties must have unique period identifiers.

---

# 13. Special and Extra Charges

Admins can create one-time additional charges.

Examples:

- Lift Repair Fund
- Painting Fund
- Festival Contribution
- Special Maintenance
- Emergency Repair Contribution

## 13.1 Charge Fields

- Charge Title
- Description
- Amount
- Due Date
- Target Flats
- Created By
- Created At
- Status

## 13.2 Targeting

An Admin can apply a charge to:

- All flats
- Selected blocks
- Selected flats

The system must show a confirmation preview containing:

- Number of affected flats
- Charge per flat
- Total amount to be billed

## 13.3 Rules

- Special charges appear separately from regular maintenance.
- Special charges support partial payments.
- Payment allocations are manually selected.
- Charges are included in outstanding dues.
- Charges must not be duplicated when a creation request is retried.
- Historical charges must remain auditable.

---

# 14. Society Income Management

The application supports maintenance income and other income.

## 14.1 Other Income Categories

Examples:

- Parking Income
- Donations
- Bank Interest
- Hall Booking
- Other Income

Admins can create custom categories.

## 14.2 Income Entry Fields

- Income ID
- Title
- Category
- Amount
- Date
- Payment Mode
- Reference Number
- Description
- Supporting Attachment (optional)
- Created By
- Created At

## 14.3 Income Rules

- Every confirmed income entry affects the financial ledger.
- Income categories must be editable.
- Posted entries are corrected through reversal, not direct deletion.
- Income records must be included in financial reports.
- Maintenance payments must not be entered again as other income.

---

# 15. Expense Management

The application must provide detailed expense tracking.

## 15.1 Expense Categories

Default examples:

- Security Salary
- Cleaning Salary
- Electricity
- Water
- Lift Maintenance
- Repairs
- Plumbing
- Gardening
- Administration
- Other

Admins can create additional categories.

## 15.2 Expense Entry Fields

- Expense ID
- Expense Title
- Amount
- Expense Date
- Category
- Vendor Name (optional)
- Payment Mode
- Transaction Reference (optional)
- Description / Remarks
- Bill or Photo Attachment (optional)
- Created By
- Created At

## 15.3 Expense Rules

- Expenses reduce available funds when posted as paid.
- Expenses must be linked to a financial ledger entry.
- Posted expenses cannot be silently overwritten.
- Reversals must restore the corresponding ledger effect.
- Attachments must be protected by role-based authorization.
- Category-wise and date-wise reports must be available.

Recurring expense automation is not required.

---

# 16. Opening Balance Management

The initial setup must support:

- Opening Cash Amount
- Opening Bank Amount
- Opening Date
- Previous Pending Maintenance Dues

The application will display one combined financial balance.

Formula:

**Opening Available Balance = Opening Cash + Opening Bank**

The application will not maintain separate cash and bank account ledgers.

Payment mode remains a transaction attribute for reporting.

## 16.1 Opening Dues

Opening dues must be linked to individual flats.

Store:

- Flat ID
- Opening Due Amount
- Reference Period (optional)
- Opening Date
- Outstanding Amount

Opening dues are receivables, not cash already received.

Payment against opening dues increases available funds only when the payment is received.

## 16.2 Opening Balance Protection

Once financial transactions begin, opening balances must not be silently edited.

Corrections require audited adjustment entries.

---

# 17. Financial Ledger and Accounting Rules

A centralized financial ledger must serve as the source of truth for available funds.

Each posted financial operation must have a unique immutable transaction ID.

## 17.1 Available Balance

**Current Available Balance = Opening Available Balance + Cash Receipts − Cash Payments + Approved Balance Adjustments**

Cash receipts include:

- Maintenance payments
- Advance payments
- Other income
- Special charge payments
- Penalty payments

Cash payments include posted society expenses and any supported refunds.

Internal allocations of previously received advance money must not change the available balance.

## 17.2 Separate Financial Concepts

The application must distinguish:

- Amount billed
- Amount collected
- Outstanding receivables
- Available funds
- Unapplied advance credits
- Other income
- Expenses
- Penalties assessed
- Penalties collected

Do not calculate available balance by simply adding all bill totals.

## 17.3 Corrections

Posted transactions are immutable.

Corrections use compensating reversal entries.

Reversal transactions must reference the original transaction.

Each financial mutation must maintain a complete audit trail.

---

# 18. Automatic PDF Receipts

Every confirmed payment must have a unique receipt.

## 18.1 Receipt Fields

- Society Name
- Society Logo
- Receipt Number
- Receipt Date
- Flat Number
- Owner Name
- Payment Amount
- Payment Mode
- Transaction Reference
- Payment Date
- Allocated Maintenance Periods
- Allocated Special Charges
- Advance Amount, if applicable
- Total Amount Received

## 18.2 Receipt Requirements

- A4-friendly professional layout.
- Suitable for printing.
- English and Gujarati rendering support.
- Unique receipt number.
- Downloadable from Admin and Member portals.
- Original payment records remain linked to receipts.
- Cancelled/reversed receipts are clearly marked.
- Receipts must not be silently regenerated with changed historical information.

Suggested numbering:

`RCT-2026-000001`

The exact receipt format can be configured during implementation.

Receipt sequence allocation must be concurrency-safe.

---

# 19. Member Portal

The Member Portal must be simple, secure, and mobile-first.

## 19.1 Member Dashboard

Display:

- Flat Number
- Current Month Maintenance
- Total Outstanding Dues
- Advance Balance
- Next Due Date
- Recent Payments
- Extra Charges
- Late Penalties

## 19.2 Maintenance History

Display a month-wise list showing:

- Month
- Maintenance Amount
- Penalty
- Amount Paid
- Pending Amount
- Status

Statuses:

- Paid
- Partially Paid
- Unpaid
- Overdue

## 19.3 Payment History

Members can view:

- Payment Date
- Payment Amount
- Payment Mode
- Receipt Number
- Allocated Bills
- Receipt Download

## 19.4 Charts

Include simple personal financial visualizations:

- Monthly Maintenance History
- Paid vs Pending
- Yearly Payment Summary

## 19.5 Multiple Flats

If a member owns multiple flats, provide a flat selector.

The member can view each flat individually and optionally see an aggregate of their own flats.

No information about unrelated flats may be exposed.

---

# 20. Notice Board

The application must include a basic notice board.

## 20.1 Admin Features

Admins can:

- Create notices.
- Edit draft or published notices.
- Publish notices.
- Archive notices.
- Pin important notices.
- Add optional attachments.

## 20.2 Notice Fields

- Notice ID
- Title
- Description
- Publication Date
- Attachment (optional)
- Pinned Status
- Publication Status
- Created By

## 20.3 Member Features

Members can:

- View published notices.
- Open attachments.
- View pinned announcements.

Notices must not expose private financial information about other members.

No SMS, WhatsApp, or email notification integration is required.

---

# 21. In-App Maintenance Reminders

The system must show maintenance reminders inside the Member Portal.

## 21.1 Reminder Conditions

- Current maintenance pending
- Due date approaching
- Maintenance overdue
- Late penalty applied
- Outstanding extra charges

## 21.2 Reminder Interface

Display contextual banners or notifications.

Examples:

"Your maintenance of ₹1,200 is due on 10 November."

"You have outstanding maintenance of ₹2,400."

Reminders must disappear or update automatically when the underlying financial state changes.

No external notification service is required.

---

# 22. Financial Reports and Analytics

The Admin Portal must provide advanced financial reporting.

## 22.1 Reports

Required reports:

1. Monthly Maintenance Collection
2. Flat-wise Outstanding Dues
3. Income Summary
4. Expense Summary
5. Income vs Expenses
6. Category-wise Expenses
7. Advance Payment Balances
8. Special Charges Collection
9. Late Penalty Report
10. Financial Year Summary
11. Payment Mode Report
12. Member Payment History
13. Opening Dues Recovery
14. Transaction Reversal Report

## 22.2 Filters

Support:

- Financial Year
- Date Range
- Month
- Flat
- Block/Wing
- Maintenance Category
- Payment Status
- Payment Mode
- Expense/Income Category

## 22.3 Charts

Use Recharts for interactive visualizations.

Charts must be responsive and readable on mobile screens.

## 22.4 Exports

Support:

- Excel (.xlsx)
- PDF reports

Excel exports must preserve numeric data types, dates, and useful column headings.

Exports must include relevant filter details and generation timestamps.

---

# 23. Financial Year Management

Use the Indian financial year.

**Start:** 1 April  
**End:** 31 March

Examples:

- FY 2026–27
- FY 2027–28

## Requirements

- Financial year selection in reports.
- Historical financial year access.
- Year-over-year comparisons.
- Opening and closing balance reporting.
- Correct carry-forward of available funds.
- Outstanding dues carried forward.
- Advance balances carried forward.

Financial year transitions must not duplicate cash receipts or expenses.

The application must not delete records when a financial year ends.

---

# 24. Excel Import and Export

## 24.1 Flat and Member Import

Provide an Excel template with:

- Block/Wing
- Flat Number
- Flat Category
- Owner Name
- Mobile Number
- Email (optional)
- Opening Pending Dues

## 24.2 Import Workflow

1. Admin downloads the template.
2. Admin fills in records.
3. Admin uploads the Excel file.
4. System validates all rows.
5. System displays a preview.
6. Invalid rows are highlighted.
7. Admin confirms import.
8. Validated records are imported.
9. An import summary is displayed.

## 24.3 Validation

Check:

- Required fields
- Valid flat numbers
- Valid maintenance categories
- Valid mobile number formats
- Duplicate flat identifiers
- Conflicting member account information
- Invalid numeric values

Repeated mobile numbers may represent the same owner owning multiple flats.

The system must not automatically create separate login identities for the same mobile number.

## 24.4 Manual Export Backup

Admins can export financial and member data.

Exports must include stable identifiers and sufficient relationship information for reconciliation.

However, Excel exports are not a complete database disaster-recovery backup.

Automatic daily database backups are not included in the initial scope.

---

# 25. Audit Log and Corrections

Every important financial operation must be auditable.

## 25.1 Audit Fields

- Audit ID
- Actor UID
- Actor Role
- Action
- Entity Type
- Entity ID
- Timestamp
- Previous Values, where appropriate
- New Values, where appropriate
- Correction Reason
- Related Transaction ID

## 25.2 Audited Actions

Include:

- Payment creation
- Payment reversal
- Expense creation
- Expense reversal
- Income creation
- Income reversal
- Maintenance rate changes
- Penalty configuration changes
- Special charge creation
- Opening balance adjustments
- Member ownership changes
- Admin account changes
- Financial settings changes

## 25.3 Correction Workflow

Example: Incorrect payment of ₹15,000 instead of ₹1,500.

1. Admin opens the original payment.
2. Admin selects Reverse.
3. Admin enters a reason.
4. System creates a reversal transaction.
5. Associated bill allocations are reversed.
6. Balances and summaries are updated.
7. Original receipt is marked cancelled.
8. Admin records the correct ₹1,500 payment.
9. A new receipt is issued.

The original payment and receipt remain accessible for audit purposes.

---

# 26. Application Navigation

## 26.1 Admin Portal

Suggested navigation:

- Dashboard
- Flats & Blocks
- Members
- Maintenance
  - Monthly Bills
  - Payment Entry
  - Outstanding Dues
  - Advance Payments
  - Extra Charges
  - Penalties
- Income
- Expenses
- Reports & Analytics
- Notices
- Audit Logs
- Admin Management
- Settings

## 26.2 Member Portal

Suggested navigation:

- Dashboard
- My Maintenance
- Payment History
- Receipts
- Notices
- My Profile

Navigation must remain clear and uncluttered.

On mobile, prioritize the most-used sections and place secondary items in an accessible menu.

---

# 27. UI/UX Design Specification

## 27.1 Design Philosophy

Use a professional SaaS visual style.

The interface must feel:

- Clean
- Modern
- Trustworthy
- Fast
- Organized
- Accessible

Avoid excessive gradients, decorative graphics, heavy shadows, and distracting animations.

## 27.2 Suggested Color System

| Purpose | Color |
|---|---|
| Primary | #2563EB |
| Background | #F8FAFC |
| Surface | #FFFFFF |
| Main Text | #0F172A |
| Secondary Text | #64748B |
| Success | #16A34A |
| Warning | #D97706 |
| Error | #DC2626 |
| Border | #E2E8F0 |

## 27.3 Typography

Use a clean sans-serif typeface for English.

Use a Gujarati-compatible font for Gujarati text.

Ensure proper Gujarati conjunct rendering, readable spacing, and consistent typography.

## 27.4 Desktop Layout

- Left sidebar
- Top navigation bar
- Dashboard cards
- Responsive charts
- Searchable data tables
- Filter controls
- Modal dialogs for quick actions

## 27.5 Mobile Layout

- Compact header
- Responsive financial cards
- Mobile-friendly charts
- Touch-friendly buttons
- Simplified tables or record cards
- Bottom navigation where appropriate
- Minimal horizontal scrolling

## 27.6 Interaction Requirements

- Loading skeletons
- Clear success/error messages
- Confirmation dialogs for important actions
- Empty states
- Form validation
- Accessible keyboard navigation
- Responsive interactions
- Subtle transitions

---

# 28. English and Gujarati Localization

The entire application must support:

- English
- Gujarati

## 28.1 Translation Coverage

Translate:

- Navigation
- Buttons
- Forms
- Field Labels
- Validation Messages
- Status Labels
- Dashboard Text
- Notifications
- Financial Reports
- Receipt Labels
- Settings

## 28.2 Language Switching

Users can change language from the application interface.

The selected language must be saved per user.

## 28.3 User-Entered Content

Owner names, society names, and descriptions remain in the language in which they were entered.

Do not automatically translate user-entered data.

## 28.4 Currency and Dates

Use Indian currency formatting.

Example:

₹1,25,000.00

Use clear, consistent date formatting.

All financial records must store canonical timestamps independently of the displayed language.

---

# 29. Progressive Web App

The application must be installable as a PWA.

## Requirements

- Web App Manifest
- Society App Icon
- Responsive Layout
- HTTPS
- Standalone Display Mode
- Appropriate Service Worker
- Install Guidance
- Update Handling

Support installation or home-screen addition on compatible Android, iOS, and desktop browsers.

The application is online-first.

Offline financial posting is not supported.

Sensitive financial records must not be indiscriminately cached by the service worker.

---

# 30. Firebase Firestore Data Model

Use the following conceptual collections.

## 30.1 Core Collections

### `society_settings`

Stores:

- Society identity
- Address
- Contact details
- Logo reference
- Block configuration
- Billing configuration
- Language defaults
- Setup status

### `users`

Stores:

- UID
- Name
- Mobile
- Email
- Role
- Account status
- Preferred language
- Created timestamp

### `blocks`

Stores:

- Block ID
- Name
- Status

### `flats`

Stores:

- Flat ID
- Flat number
- Block ID
- Category ID
- Status
- Current owner reference

### `ownerships`

Stores historical ownership relationships:

- Ownership ID
- Flat ID
- Member UID
- Start Date
- End Date
- Status

### `maintenance_categories`

Stores:

- Category ID
- Name
- Status

### `maintenance_rates`

Stores:

- Rate ID
- Category ID
- Amount
- Effective Date
- Created By

### `maintenance_bills`

Stores:

- Bill ID
- Flat ID
- Billing Period
- Amount
- Penalty Total
- Paid Amount
- Outstanding Amount
- Status
- Owner Snapshot

### `payments`

Stores:

- Payment ID
- Flat ID
- Member UID
- Amount
- Date
- Payment Mode
- Reference
- Status
- Created By

### `payment_allocations`

Stores:

- Allocation ID
- Payment ID
- Bill or Charge ID
- Allocated Amount

### `advance_credits`

Stores:

- Credit ID
- Flat ID
- Original Payment ID
- Original Amount
- Remaining Amount
- Status

### `advance_applications`

Stores:

- Application ID
- Credit ID
- Bill or Charge ID
- Applied Amount
- Created By

### `special_charges`

Stores:

- Charge ID
- Title
- Description
- Amount
- Targeting Configuration
- Due Date
- Status

### `special_charge_assessments`

Stores individual flat-level charges.

### `penalty_assessments`

Stores:

- Penalty ID
- Bill ID
- Policy Version
- Assessment Period
- Amount
- Status

### `income`

Stores non-maintenance income records.

### `expenses`

Stores detailed expense records.

### `financial_ledger`

Stores immutable financial postings and reversals.

### `receipts`

Stores receipt metadata, payment references, and generated file paths.

### `notices`

Stores society announcements.

### `audit_logs`

Stores administrative and financial activity records.

### `financial_summaries`

Stores dashboard-ready aggregates.

### `billing_jobs`

Stores scheduled billing execution state and errors.

### `import_jobs`

Stores Excel import processing status.

## 30.2 Collection Design Principles

- Use immutable Firestore document IDs.
- Store financial amounts as integer paise, not floating-point rupees.
- Use Firestore timestamps for canonical event times.
- Maintain appropriate composite indexes.
- Avoid unbounded document growth.
- Do not store large arrays of payment history inside flat documents.
- Avoid hotspot-prone global counters where contention becomes a problem.
- Use server-side validation and transactions.
- Keep sensitive account mappings inaccessible to ordinary clients.

---

# 31. Security Requirements

## 31.1 Authentication

Use Firebase Authentication.

All protected routes require an authenticated session.

## 31.2 Authorization

Implement strict role-based authorization.

Admin access is restricted to active Admin accounts.

Member access is restricted to flats associated with the authenticated user.

A member must not be able to change a request parameter to access another flat's records.

## 31.3 Financial Mutation Security

Clients must not directly create or edit authoritative financial ledger entries.

Use Cloud Functions or trusted backend services for:

- Payments
- Allocations
- Reversals
- Billing
- Penalties
- Opening balance adjustments
- Advance applications
- Financial summary updates

## 31.4 File Security

Receipt PDFs and uploaded bills must be protected.

Use authenticated, authorized file access.

Avoid permanent publicly accessible receipt links.

## 31.5 Additional Protections

- Firebase App Check
- Rate limiting
- Server-side input validation
- Secure password handling
- Protected environment variables
- Audit logging
- Least-privilege service accounts
- Safe error handling
- Protection against duplicate submissions

---

# 32. Performance Requirements

The application should feel fast and responsive.

## Targets

- Initial dashboard loads efficiently on typical mobile connections.
- Common data tables use pagination or bounded queries.
- Search uses indexed Firestore queries.
- Financial summary cards update promptly after confirmed transactions.
- Payment posting remains correct under concurrent Admin activity.
- Long-running exports and imports do not block the interface.
- Mobile layouts remain responsive during chart rendering.

Avoid loading the entire financial database into the browser.

Use appropriate indexes, caching, server-side aggregation, and lazy loading.

---

# 33. Reliability and Concurrency

Financial correctness is a critical requirement.

## 33.1 Atomic Operations

Payment posting must update all related financial state consistently.

If any required posting operation fails, the transaction must not be partially committed.

## 33.2 Idempotency

All financial mutation endpoints must support idempotency keys.

Repeated requests must not create duplicate payments or charges.

## 33.3 Concurrent Admins

The system must safely handle multiple administrators recording transactions simultaneously.

Use Firestore transactions and appropriate contention controls.

## 33.4 Scheduled Jobs

Scheduled billing and penalty jobs must support:

- Safe retries
- Duplicate prevention
- Execution logging
- Failure monitoring
- Recovery from interrupted execution

## 33.5 Auditability

No posted financial transaction may disappear silently.

Corrections must preserve the original record and its reversal history.

---

# 34. Testing Requirements

## 34.1 Functional Testing

Test:

- Initial setup wizard
- Flat creation
- Member creation
- Multiple-flat ownership
- Category maintenance rates
- Monthly billing
- Partial payments
- Multiple bill allocations
- Advance receipts
- Advance applications
- Penalty calculations
- Extra charges
- Income and expenses
- Receipt generation
- Ownership transfers
- Excel imports
- Reports
- Language switching
- Notice board

## 34.2 Financial Testing

Test:

- Duplicate payment submissions
- Concurrent Admin payments
- Reversal after partial payment
- Reversal of advance receipts
- Advance credit application
- Double-counting prevention
- Opening dues collection
- Rate changes between months
- Financial year transitions
- Duplicate scheduled jobs
- Penalty grace periods
- Partial allocations
- Balance reconciliation

## 34.3 Security Testing

Test:

- Member accessing another flat
- Member accessing Admin APIs
- Disabled Admin access
- Invalid mobile authentication
- Account enumeration protection
- Unauthorized file downloads
- Forged payment requests
- Firestore Security Rules
- Storage Security Rules

## 34.4 Localization Testing

Test all important workflows in English and Gujarati.

Ensure Gujarati PDF receipts render correctly.

## 34.5 PWA Testing

Test installation and navigation on:

- iPhone Safari
- Android Chrome
- Desktop Chrome
- Desktop Safari

---

# 35. Development Phases

## Phase 1 — Foundation

- Next.js project setup
- Firebase integration
- Authentication
- Role-based access
- English/Gujarati localization
- Professional UI design system
- PWA configuration

## Phase 2 — Society Setup

- Initial setup wizard
- Society settings
- Block management
- Flat management
- Maintenance categories
- Member management
- Excel import

## Phase 3 — Maintenance Engine

- Automatic monthly billing
- Bill generation
- Due date calculations
- Outstanding dues
- Configurable penalties
- Special charges

## Phase 4 — Payments and Accounting

- Manual payment entry
- Manual bill allocation
- Partial payments
- Advance payments
- Financial ledger
- Opening balances
- Reversal workflows
- PDF receipts

## Phase 5 — Income and Expenses

- Income categories
- Other income
- Expense categories
- Detailed expenses
- Bill attachments
- Financial balance reconciliation

## Phase 6 — Dashboards and Reports

- Real-time Admin Dashboard
- Advanced analytics
- Member Dashboard
- Payment history
- Financial year reports
- Excel/PDF exports

## Phase 7 — Notices and Finalization

- Notice board
- In-app reminders
- Audit log interface
- Performance optimization
- Security testing
- Financial reconciliation testing
- Deployment

---

# 36. Acceptance Criteria

The application is ready for production only when:

1. An Admin can complete the society setup wizard.
2. Flats can be created manually and through Excel import.
3. Members can log in using mobile number and password.
4. Owners can access only their linked flats.
5. Maintenance bills are generated automatically every month.
6. Duplicate monthly bills cannot be created.
7. Admins can record payments against explicitly selected bills.
8. Partial payments update outstanding dues correctly.
9. Advance payments are handled without double counting.
10. Late penalties follow configured policies.
11. Special charges can be assigned to selected flats.
12. Income and expenses correctly affect available funds.
13. Every confirmed payment has a unique PDF receipt.
14. Financial corrections preserve audit history.
15. Multiple Admins can work concurrently without corrupting balances.
16. Admin Dashboard data updates in real time.
17. Member Dashboard shows correct personal records.
18. English and Gujarati interfaces function correctly.
19. The PWA works on supported mobile and desktop browsers.
20. Excel and PDF reports can be generated.
21. Security rules prevent unauthorized financial access.
22. Financial ledger totals reconcile with the dashboard and reports.

---

# 37. Explicitly Excluded Features

The following features must not be added without a new requirement:

- Multi-society SaaS management
- Subscription billing
- Online payment gateway
- Member-submitted payment confirmations
- WhatsApp reminders
- SMS reminders
- Email reminders
- Visitor management
- Complaint management
- Parking allocation management
- Facility booking
- Tenant login
- Society-wide financial visibility for members
- Recurring expense automation
- Separate cash and bank account balances
- Quarterly or annual maintenance billing
- Offline financial transactions
- Automatic daily database backup

The application must remain focused on society maintenance and financial management.

---

# 38. Implementation Guidance for AI Coding Tools

When implementing this PRD:

1. Follow the requirements without adding unnecessary modules.
2. Build a production-quality application rather than a static demonstration.
3. Use actual Firebase integration, not mock data for production workflows.
4. Enforce financial permissions on the backend.
5. Use integer paise for all monetary calculations.
6. Make financial posting transactional and idempotent.
7. Use server-side scheduled jobs for monthly billing.
8. Maintain immutable ledger records and audited reversals.
9. Build fully responsive interfaces.
10. Implement complete English and Gujarati translations.
11. Create proper loading, empty, error, and success states.
12. Keep the code modular and maintainable.
13. Document Firebase environment configuration.
14. Provide required Firestore indexes and security rules.
15. Provide Storage security rules.
16. Implement automated tests for critical accounting workflows.
17. Do not mark the application complete until financial reconciliation and security tests pass.

---

# 39. Final Product Vision

Build a secure, professional, bilingual, mobile-first Society Maintenance & Expense Management System that simplifies monthly maintenance collection, tracks society finances accurately, provides useful financial analytics, and allows flat owners to view their personal financial records.

The application must combine the simplicity of a modern financial dashboard with the reliability expected from an accounting system.

**The highest priorities are financial correctness, security, usability, and maintainability.**

**End of PRD — Version 1.0**