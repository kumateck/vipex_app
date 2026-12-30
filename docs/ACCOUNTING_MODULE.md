# Accounting Module

## Scope

The accounting module is implemented as a controlled ledger system for branch-based operations.

It covers:

- chart of accounts
- accounting setup UI for master-data maintenance
- journal batches, entries, and lines
- payroll accrual journal posting
- daily cash confirmation
- expense request approval and posting
- tax journal capture and filing review
- financial reporting from posted journal lines

## Core Rules

- Every accounting entry belongs to a `branch`.
- `location` is optional and acts as a branch sub-dimension.
- `recorded_by_user_id` is used for audit.
- Raw operational activity is not the general ledger.
- Only approved or confirmed accounting events post to the general ledger.
- Payment tax calculation uses the active company tax profile/components with the existing Ghana fallback. Tax data exports preserve saved payment snapshots.
- Accounting is gated by its company module; explicit module state takes precedence over the legacy `companies.use_accounting` flag.

## Permissions

Accounting now uses explicit permission keys in addition to the company-level module toggle:

- `CanReadAccounting`
- `CanManageAccountingSetup`
- `CanManageTaxFiling`
- `CanPostAccountingEntries`

Current intent:

- `CanReadAccounting`
  - view accounting reports and accounting read endpoints
- `CanManageAccountingSetup`
  - manage chart of accounts, expense categories, approval policies, company bank accounts, tax profiles, and tax components
- `CanManageTaxFiling`
  - manage tax filing periods and filing actions on tax journal items
- `CanPostAccountingEntries`
  - create, approve, pay, confirm, and post accounting entry workflows such as daily cash and expenses

UI gating:

- `/accounting/reports` requires `CanReadAccounting`
- `/accounting/setup` requires `CanManageAccountingSetup`
- `/accounting/tax` requires `CanCreateTaxFilingPeriod` (the current exact page override)
- `/accounting/daily-cash` and `/accounting/expenses` require `CanPostAccountingEntries`

Role-management support:

- the role create dialog and role permissions dialog now include quick finance presets
- current presets cover:
  - accounting viewer
  - accounting setup admin
  - tax filing officer
  - accounting operations
  - accounting full access

Backend gating:

- accounting setup read endpoints allow either `CanReadAccounting` or `CanManageAccountingSetup`
- accounting setup mutations require `CanManageAccountingSetup`
- tax filing mutations require `CanManageTaxFiling`
- accounting posting workflows require `CanPostAccountingEntries`

## Audit Trail

Accounting setup changes are now audit-logged through the shared audit logger.

Current coverage:

- account creation and update
- account deletion when the account has no ledger activity or setup associations
- expense category creation and update
- approval policy creation and update
- company bank account creation and update
- tax profile creation and update
- tax component creation and update

Audit payload shape:

- actor user id
- entity type and entity id
- action code
- message
- metadata with `before`, `patch`, and `after` where applicable

This means accounting setup changes are now traceable at entity level, not just protected by permissions.

External audit evidence includes opening, period and closing trial balance totals,
posted journal lines with source links, and daily cash confirmations with recorded
variances and posting references. The accounting reports require company accounting
enablement and their dedicated read permissions. See [External audit evidence](AUDIT_EVIDENCE.md).

## Standalone Enablement

The accounting module is standalone at company level.

- If `companies.use_accounting = false`, accounting routes are blocked.
- Accounting pages are hidden from the sidebar.
- Direct navigation to accounting pages shows a disabled state.
- Payment, parcel, cashier, queue, and delivery flows continue to operate normally.
- Payment-side tax journal capture is skipped while accounting is disabled.
- Head office can manage the toggle from `/settings/company`, which uses the existing company module controls and keeps the company flag in sync.

This means the company can run the operational system without forcing accounting adoption.

## Data Model

Main tables in [src/db/schemas/accounting.ts](/Users/gigisiri/Business/Employment/vipex/vipex_app/src/db/schemas/accounting.ts):

- `chart_of_accounts`
- `company_bank_accounts`
- `expense_categories`
- `accounting_approval_policies`
- `petty_cash_funds`
- `journal_batches`
- `journal_entries`
- `journal_lines`
- `daily_cash_confirmations`
- `expense_requests`
- `petty_cash_replenishments`
- `cash_to_bank_transfers`
- `tax_filing_periods`
- `tax_journal_items`
- `tax_filing_audit_logs`

Supporting enums are in [src/db/schemas/enums.ts](/Users/gigisiri/Business/Employment/vipex/vipex_app/src/db/schemas/enums.ts).

## Seeded Accounts

Seed script:

- [scripts/seed_accounting.ts](/Users/gigisiri/Business/Employment/vipex/vipex_app/scripts/seed_accounting.ts)

The seed includes:

- asset accounts
- liability accounts
- equity accounts
- revenue accounts
- expense accounts
- company bank placeholders
- expense categories mapped to accounts
- approval policies
- branch petty cash funds
- Ghana tax profile and components

Run after migration:

```bash
bun run seed:accounting
```

## Accounting Setup

Frontend:

- [src/features/accounting/pages/accounting-setup-page.tsx](/Users/gigisiri/Business/Employment/vipex/vipex_app/src/features/accounting/pages/accounting-setup-page.tsx)
- route: `/accounting/setup`

Backend:

- routes: [src/server/features/accounting/routes.ts](/Users/gigisiri/Business/Employment/vipex/vipex_app/src/server/features/accounting/routes.ts)
- service: [src/server/features/accounting/service.ts](/Users/gigisiri/Business/Employment/vipex/vipex_app/src/server/features/accounting/service.ts)
- repository: [src/server/features/accounting/repository.ts](/Users/gigisiri/Business/Employment/vipex/vipex_app/src/server/features/accounting/repository.ts)

Current setup management supports:

- create and update chart of accounts
- delete chart of accounts when the account has no journal activity, setup mappings, petty cash linkage, or child accounts
- set account code, name, class, parent, postable flag, and active flag
- create and update expense categories
- map each expense category to an expense account
- create and update approval policies
- define threshold amount, approval level, and funding-source scope
- create and update company bank accounts
- map company bank accounts to asset ledger accounts
- create and update tax profiles
- create and update tax components within each tax profile
- activate or deactivate all accounting setup masters above

Safety guardrails now enforced:

- accounts cannot be deactivated while referenced by journal lines, expense categories, bank accounts, or petty cash funds
- accounts cannot change class after journal activity exists
- postable accounts cannot be converted to summary accounts while still actively referenced
- accounts cannot be deleted while referenced by journal lines, expense categories, bank accounts, petty cash funds, or child accounts
- expense categories cannot be deactivated while requests are still open
- expense category mapped accounts cannot be changed after posted expense requests exist
- company bank accounts cannot be deactivated while linked expense requests are still open
- company bank account mapped ledger accounts cannot be changed after posted expense requests exist
- tax profiles cannot be deactivated while referenced by payroll compensation, tax journals, or tax components

Notes:

- the setup page is also company-gated by accounting enablement
- inactive setup records remain visible for maintenance
- admins can open a setup record and review its inline change history directly inside `/accounting/setup`
- the inline history panel currently covers accounts, expense categories, approval policies, company bank accounts, tax profiles, and tax components
- expense category mapping prefers active postable expense accounts
- company bank account mapping prefers active postable asset accounts
- seeded accounts are still useful as the baseline, but finance can now maintain names and mappings from the frontend
- tax profile maintenance does not alter the Ghana tax computation logic; it only manages profile records used around posting and filing review
- tax component maintenance stores profile metadata for finance and payroll reference, but the current Ghana tax compute path remains unchanged

## Daily Cash Confirmation

Backend:

- routes: [src/server/features/accounting/routes.ts](/Users/gigisiri/Business/Employment/vipex/vipex_app/src/server/features/accounting/routes.ts)
- service: [src/server/features/accounting/service.ts](/Users/gigisiri/Business/Employment/vipex/vipex_app/src/server/features/accounting/service.ts)

Frontend:

- [src/features/accounting/pages/accounting-daily-cash-page.tsx](/Users/gigisiri/Business/Employment/vipex/vipex_app/src/features/accounting/pages/accounting-daily-cash-page.tsx)

Workflow:

1. Accountant selects branch, optional location, optional cashier, and date.
2. System can pull expected totals from recorded payments using:
   - `cashSalesPsw`
   - `nonCashSalesPsw`
   - `totalSalesPsw`
   - sender / receiver / delivery splits
   - principal cash split
   - delivery cash split
   - selected cashier session context when available
3. Expected physical cash auto-defaults from the selected branch, location, cashier, and date unless the user manually overrides it.
4. Accountant records counted physical cash.
5. Record is created as `DRAFT`.
6. Accountant confirms it.
7. Confirmed record is posted to the ledger.

Posting rule:

- Dr `1120 Confirmed Sales Cash - Branch`
- Cr `4000 Parcel Revenue`
- Cr `4010 Delivery Revenue`
- If shortage:
  - Dr `5210 Cash Shortage Expense`
- If overage:
  - Cr `4030 Cash Overage Income`

Important:

- Expected physical cash uses only cash payments.
- Non-cash collections are shown separately for review.
- When a cashier session exists for the selected cashier and day, the screen also shows session status, expected closing balance, reported closing balance, and session variance.
- The UI can use session closing or expected closing balances to prefill counted cash.
- Revenue posting is split between parcel revenue and delivery revenue based on the cash payment mix for the selected confirmation scope.

## Payroll Posting

Backend integration:

- payroll service: [src/server/features/payroll/service.ts](/Users/gigisiri/Business/Employment/vipex/vipex_app/src/server/features/payroll/service.ts)
- shared posting service: [src/server/features/accounting/posting.service.ts](/Users/gigisiri/Business/Employment/vipex/vipex_app/src/server/features/accounting/posting.service.ts)

Workflow:

1. Payroll cycle is created.
2. Payroll cycle is run.
3. Payroll cycle is approved.
4. Approved payroll is journalized.
5. Posted payroll can be reversed if a reopen is needed.

Posting rule:

- Dr `5190 Compensation`
- Cr `2100 Accrued Expenses`

Current implementation notes:

- posting is grouped by branch using payroll run snapshots
- posting requires accounting to be enabled for the company
- posting requires seeded chart accounts from [scripts/seed_accounting.ts](/Users/gigisiri/Business/Employment/vipex/vipex_app/scripts/seed_accounting.ts)
- journal source type is `PAYROLL`
- reversal posts a new balanced journal batch with debits and credits swapped from the original payroll batch
- reversing a payroll journal moves the cycle back to `APPROVED`, after which payroll can be reopened

## Expense Requests

Frontend:

- [src/features/accounting/pages/accounting-expenses-page.tsx](/Users/gigisiri/Business/Employment/vipex/vipex_app/src/features/accounting/pages/accounting-expenses-page.tsx)

Workflow:

1. User records expense request.
2. Request is submitted.
3. Approved or rejected.
4. Approved request is marked paid.
5. Paid request is posted to the ledger.

Funding sources:

- `PETTY_CASH`
- `SALES_CASH`
- `COMPANY_BANK`

Posting rule:

- Dr mapped expense account
- Cr source cash account

Source cash account selection:

- petty cash -> branch petty cash fund account
- sales cash -> `1120 Confirmed Sales Cash - Branch`
- company bank -> selected company bank account

## Tax Workflow

Frontend:

- [src/features/accounting/pages/accounting-tax-page.tsx](/Users/gigisiri/Business/Employment/vipex/vipex_app/src/features/accounting/pages/accounting-tax-page.tsx)

Tax journal capture:

- taxable payment creation automatically records tax journal items
- implemented in [src/server/features/payments/service.ts](/Users/gigisiri/Business/Employment/vipex/vipex_app/src/server/features/payments/service.ts)

Tax item statuses:

- `UNFILED`
- `READY_FOR_FILING`
- `FILED`
- `EXCLUDED`

Tax filing period statuses:

- `OPEN`
- `UNDER_REVIEW`
- `SUBMITTED`
- `CLOSED`

Period workflow:

1. Create filing period.
2. Move to `UNDER_REVIEW`.
3. Submit period.
4. Close period.

Enforcement:

- a period cannot be submitted without tax items
- a period cannot be closed until all linked items are either `FILED` or `EXCLUDED`

Item workflow:

1. Item is created as `UNFILED`.
2. Reviewer marks item `READY_FOR_FILING`.
3. Reviewer marks item `FILED`.
4. Optional exclusion uses `EXCLUDED` and requires a reason.

Notes:

- Filing status does not alter tax calculation.
- Excluded items remain visible.
- Audit log is stored in `tax_filing_audit_logs`.

## Reports

Web and desktop journal reports suppress embedded database keys in memo text on screen
and in exports. The external audit journal shows the available source reference and
approval and posting names. JSON retains the source keys for reconciliation.

Frontend:

- [src/features/accounting/pages/accounting-reports-page.tsx](/Users/gigisiri/Business/Employment/vipex/vipex_app/src/features/accounting/pages/accounting-reports-page.tsx)

Implemented reports:

- Trial Balance
- Account Statement
- Income Statement
- Profit & Loss
- Balance Sheet
- Cash Flow
- Monthly Branch Summary

Frontend packaging:

- CSV export for the active report
- print-friendly report output for the active report

Report source:

- posted journal lines only

Monthly branch summary:

- same account split by branch
- branch totals side by side
- overall total on the right

This matches the internal management reporting requirement rather than legal group consolidation.

## Routes

Frontend routes:

- `/accounting/daily-cash`
- `/accounting/expenses`
- `/accounting/tax`
- `/accounting/reports`

Backend routes are under `/v1/accounting`.

Key endpoints:

- `GET /accounting/daily-cash-expected`
- `GET /accounting/daily-cash-confirmations`
- `POST /accounting/daily-cash-confirmations`
- `POST /accounting/daily-cash-confirmations/:id/confirm`
- `POST /accounting/daily-cash-confirmations/:id/post`
- `GET /accounting/expense-requests`
- `POST /accounting/expense-requests`
- `POST /accounting/expense-requests/:id/submit`
- `POST /accounting/expense-requests/:id/approve`
- `POST /accounting/expense-requests/:id/reject`
- `POST /accounting/expense-requests/:id/pay`
- `POST /accounting/expense-requests/:id/post`
- `GET /accounting/tax-filing-periods`
- `POST /accounting/tax-filing-periods`
- `POST /accounting/tax-filing-periods/:id/review`
- `POST /accounting/tax-filing-periods/:id/submit`
- `POST /accounting/tax-filing-periods/:id/close`
- `GET /accounting/tax-journal-items`
- `POST /accounting/tax-journal-items/:id/ready`
- `POST /accounting/tax-journal-items/:id/file`
- `POST /accounting/tax-journal-items/:id/exclude`
- `GET /accounting/reports/trial-balance`
- `GET /accounting/reports/account-statement`
- `GET /accounting/reports/income-statement`
- `GET /accounting/reports/profit-loss`
- `GET /accounting/reports/balance-sheet`
- `GET /accounting/reports/cash-flow`
- `GET /accounting/reports/monthly-branch-summary`

## Table layout

Every accounting table uses the shared client table (`AccountingClientTable` in
`src/features/accounting/components/accounting-table/`, built on `ClientDataTable`). It keeps the
behaviour of the old tables: a search box that matches the same column values, 10 rows per page
with 10/20/50 page sizes, and header sorting in the browser. Related fields are grouped into one
labelled cell (`StackedCell`). Each group keeps the sort id of its first field.

| Screen                                     | Columns                                                                                                                                                       |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Daily cash (drafts, approvals, recorded)   | Date · Location (Branch, Location) · Cashier · Counted (Cash, MTN, Telecel, Airtel) · Expected (Cash, MTN, Telecel, Airtel) · Variance · Status · Action      |
| Expenses (all stages)                      | Recorded · Expense (Category, Purpose, Reference when set) · Amount · Payment (Funding, Bank) · Status · Action                                               |
| Tax filing periods                         | Period (Name, From, To) · Status · Notes · Action                                                                                                             |
| Tax journal items                          | Posting Date · Source (Branch, Source) · Amounts (Tax base, Tax total) · Components (VAT, GETFund, NHIL, COVID) · Filing (Period, Reviewed) · Status · Action |
| Setup: chart of accounts                   | Account (Code, Name, Label) · Classification (Class, Parent, Posting) · Status · Action                                                                       |
| Setup: bank accounts                       | Account (Name, Account no.) · Bank (Bank, Branch) · Ledger · Status · Action                                                                                  |
| Setup: expense categories                  | Category (Code, Name) · Ledger · Status · Action                                                                                                              |
| Setup: approval policies                   | Policy (Code, Name) · Limit · Rules (Funding, Approval, Auto authorize) · Status · Action                                                                     |
| Setup: tax components                      | Component (Key, Profile) · Rate (Fraction, Basis, Order) · Period (From, To) · Status · Action                                                                |
| Setup: tax profiles                        | Profile · Dates (Created, Updated) · Status · Action                                                                                                          |
| Trial balance                              | Account (Code, Name) · Amounts (Debit, Credit)                                                                                                                |
| Income statement, P&L, balance sheet lines | Account (Code, Name) · Amount                                                                                                                                 |
| Account statement                          | Date · Memo · Location (Branch, Location) · Amounts (Debit, Credit, Balance)                                                                                  |
| Monthly branch summary                     | Account (Code, Description) · one column per branch · Total                                                                                                   |

Requests, permissions, row actions and dialogs are unchanged. Tables on mixed pages (forms and
KPIs beside a table) sit under a titled section instead of a nested card.

QA:

1. Each screen above shows the listed groups; empty values show `-`.
2. Searching for a value that appears only in a second line (a location, a purpose, a bank name)
   still finds the row.
3. Sorting the Account column orders by code; the Location column orders by branch.
4. Row actions (Confirm, Post, Submit, Approve, Reject, Pay, Ready, Filed, Exclude, Review, Close,
   Edit) behave as before.
5. Page size switches between 10, 20 and 50.

## Page behaviour (ERP layout, 2026-12-08)

Web and desktop only; requests, payloads, permissions and toasts are unchanged.

- **All accounting pages** (setup, daily cash, expenses, tax, journal entries, tax data) open with
  the shared page header (title, description, actions). Daily cash, expenses and tax show an
  in-page error with **Retry** when their list fails to load, instead of an empty table.
- **Setup (`/accounting/setup`)**: each of the six tabs shows only its table. **New …** above the
  table (create permission) opens an empty form in a dialog; **Edit** in the row menu (update
  permission) opens the same dialog with the record, its change history and **Delete** when allowed.
  - Create, update and delete each ask for confirmation in the app. Missing required values, an
    invalid amount limit or missing permission are reported before the confirmation opens.
  - A successful save or delete closes the dialog and refreshes the table. A failed one shows the
    error and keeps the dialog open with the entered values.
  - **Cancel** discards the edits. Escape, an outside click or the close button asks first when there
    are unsaved edits. The dialog cannot be closed while a save or delete is running.
  - The account delete rule is shown under the fields; deleting an account keeps its own
    confirmation with the linked expense category option.
  - Yes/no choices are selects (Active/Inactive, Yes/No); empty number fields still save as 0. A new
    tax component starts on the last selected profile, or the first one.
- **Journal entries (`/accounting/journal-entries`)**: sections Entry (branch, location, date,
  memo), Lines (Add Line in the section header, one row per line with a remove button) and
  Approval policy. The action bar shows the debit and credit totals, **Reset** and **Post Entry**;
  Post Entry stays disabled until the entry balances. The entry date is still sent as `yyyy-MM-dd`.
- **Tax data (`/accounting/tax-data`)**: the records table is the shared table with grouped
  columns Action · Parcel (Invoice, Tracking, Booked) · Route · Sender · Receiver · Goods
  (Content, Details, Value) · tax amounts · Payments, 50 rows per page (20/50/100/500). The API
  returns `hasMore` without a total, so Previous/Next server paging is kept. The counts picker
  table is unchanged.

QA:

1. Setup, on each of the six tabs:
   - **New …** opens an empty dialog, also right after editing a record. Saving without a required
     value shows the message and no confirmation.
   - Save, then **Cancel** in the confirmation: nothing is saved and the values stay. Confirm: the
     dialog closes and the table shows the record.
   - **Edit** opens the dialog with the record and its history; updating also asks for confirmation.
   - Change a value and press Escape: "Leave without saving?" appears.
   - **Delete** asks for confirmation; a refused delete keeps the dialog open and shows the reason.
   - Without create permission there is no **New …** button; without update permission the row menu
     is disabled.
2. Daily cash / expenses / tax: with the API stopped, the page shows "This page could not be
   loaded" with Retry; Retry reloads once the API is back.
3. Journal entries: Post Entry is disabled until debits equal credits; Reset clears the memo and
   lines but keeps branch, location and date; a posted entry shows the same toast as before.
4. Tax data: load records, sort and page the table, open a row action; Next/Previous still fetch
   the next server page.

## Current Limitations

- Daily cash confirmation defaults are derived from recorded payments and session summaries, but accountant batches are not auto-created from session closure yet.
- Revenue posting is split between parcel revenue and delivery revenue, but not yet into finer sub-accounts such as sender vs receiver revenue.
- Tax filing close enforcement is implemented, but accounting action endpoints still rely on record IDs and should be tightened further with explicit company ownership checks if you want stricter tenant isolation.
- Export supports CSV and browser print output; richer packaged exports such as PDF or spreadsheet templates are not implemented yet.

## Verification

Recommended checks:

```bash
bunx tsc --noEmit
bun scripts/generate-routes.ts
```

## Parcel tax data generation

`/accounting/tax-data` provides the legacy count, Get data, export-list, Excel, and confirm
workflow using recorded principal-payment taxes. The filter dialog selects a source-to-destination
route and booking date; Count shows the full amount/occurrence distribution, while Get data
uses an exact paid amount and a server-enforced total occurrence cap (1–500). Read/export requires `CanReadAccounting`;
confirmation requires the new `CanConfirmParcelTaxData` grant. Both enforce accounting
module and authenticated company/source-branch scope. No roles are auto-granted confirmation.

Confirmation marks selected parcel tax flags with transactional audit; it does not file a
return or change tax journal statuses. See [Parcel Tax Data Generation](PARCEL_TAX_DATA.md)
for snapshot, tax component, selection, API, client, failure, and validation details.

Documentation mismatch: the broad `CanManageTaxFiling` name in older permission sections
above is legacy intent, not a current permission for this workflow. Current filing actions
use their dedicated action permissions; tax-data confirmation uses `CanConfirmParcelTaxData`.
