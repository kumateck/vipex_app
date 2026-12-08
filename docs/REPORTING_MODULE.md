# Reporting Module

## Overview

The reporting module provides a shared read layer for operational reports that span HR, payroll, customers, parcels, and cashier activity.

UI entry points:

- `/reports`
- `/reports/parcels/daily-audit`
- `/reports/parcels/analytics`
- `/reports/customers/top`
- `/reports/customers/inactive`
- `/reports/customers/overdue`
- `/accounting/reports`

Backend entry points:

- `/v1/reports/*`
- `/v1/accounting/reports/*`

## Current Reports Center Scope

The shared reports page at `/reports` currently supports:

- Employee master report
- Attendance register
- Leave requests report
- Payroll register
- Payroll overtime report
- Payroll adjustments report
- Customer statement
- Parcel status summary
- Shift revenue report
- Branch profitability report
- Credit exposure report
- Customer credit aging detail report
- To-be-paid outstanding report
- To-be-paid collections reconciliation report
- Daily cash confirmations report
- Expense by category report
- Payroll journal reconciliation report
- Delivery performance report
- Daily Cashier Sales report
- Sticker Print Usage report

Accounting-specific financial statements remain under `/accounting/reports`.

## Audit trail reports

Six read-only APIs under `/v1/reports/audit/*` expose the audit history behind the
User, Module, Entity, Suspicious Changes, Deleted Parcels, and User Role Permissions
reports. Each route requires `CanListAuditLogs`, its own report permission, and an
authenticated company. Audit trail reports read events across that company.

The APIs filter and paginate stored audit events. Deleted Parcels shows
`PARCEL_SOFT_DELETED` events for parcels, including recorded deletion and payment
details when present. User Role Permissions shows events recorded on role entities.
Suspicious Changes uses case-insensitive keyword matches in the action or message.
These matches are audit signals for review.

API clients on web, desktop, and mobile can call the same routes with a staff
session. The existing web and desktop report screens currently use the shared
`/v1/audit/logs` endpoint. See the [audit report API contract](api/REPORTING.md#audit-trail-reports)
for filters, responses, and failure cases.

## External audit evidence

The APIs under `/v1/reports/audit/evidence/*` provide a trial balance and source
registers for posted journals, cash confirmations, bank settlements, and parcel
payments. They expose period control totals, cash and bank exception filters,
and CSV downloads with separate read permissions for each evidence area.
See [External audit evidence](AUDIT_EVIDENCE.md) for calculations and QA scenarios.

## Operational audit reports

The APIs under `/v1/reports/audit/operations/*` expose parcel lifecycle, consignment
receiving, internal transfers, discrepancies, and parcel reconciliation cases.
They provide filtered control totals and CSV evidence for tracing individual parcels
and custody exceptions. See [Operational audit reports](AUDIT_EVIDENCE.md#operational-audit-reports).

## Print and Export Pattern

Operational reports use a shared frontend print/export pattern:

- report filters are rendered on the page
- the visible table is exportable to CSV
- the printable document is rendered through a hidden shared print component
- printing is handled by `react-to-print`
- print layout is formatted for company letterhead-friendly `Letter` pages

Core frontend files:

- [src/features/reporting/pages/reports-page.tsx](/Users/gigisiri/Business/Employment/vipex/vipex_app/src/features/reporting/pages/reports-page.tsx)
- [src/features/reporting/components/printable-report-document.tsx](/Users/gigisiri/Business/Employment/vipex/vipex_app/src/features/reporting/components/printable-report-document.tsx)
- [src/features/reporting/api/reporting.api.ts](/Users/gigisiri/Business/Employment/vipex/vipex_app/src/features/reporting/api/reporting.api.ts)

## Backend Endpoints

Implemented:

- `GET /v1/reports/employees`
- `GET /v1/reports/attendance`
- `GET /v1/reports/leave-requests`
- `GET /v1/reports/payroll-register`
- `GET /v1/reports/payroll-overtime`
- `GET /v1/reports/payroll-adjustments`
- `GET /v1/reports/payroll-journal-reconciliation`
- `GET /v1/reports/cashier-performance`
- `GET /v1/reports/daily-cash-confirmations`
- `GET /v1/reports/expense-by-category`
- `GET /v1/reports/shift-revenue`
- `GET /v1/reports/branch-profitability`
- `GET /v1/reports/credit-exposure`
- `GET /v1/reports/customer-credit-aging-detail`
- `GET /v1/reports/tobepaid-outstanding`
- `GET /v1/reports/tobepaid-collections-reconciliation`
- `GET /v1/reports/parcel-status-summary`
- `GET /v1/reports/delivery-performance`
- `GET /v1/reports/daily-cashier-sales`
- `GET /v1/reports/daily-cashier-sales/cashiers`
- `GET /v1/reports/accounting/storage-waivers`
- `GET /v1/reports/sticker-print-usage`
- `GET /v1/reports/daily-parcel-audit`
- `GET /v1/reports/customer-performance`
- `GET /v1/reports/customer-performance/branches`
- `GET /v1/reports/inactive-customers`
- `GET /v1/reports/inactive-customers/branches`
- `GET /v1/reports/customer-overdue`

Report notes:

- Credit exposure is the customer-level summary of outstanding balances by aging bucket.
- Customer credit aging detail expands that into open charge-level items with allocation progress and age bucket.
- To-be-paid outstanding shows unpaid receiver principal after direct principal payments.
- To-be-paid collections reconciliation extends that view by combining direct principal payments with delivery-posted customer credit charges to show recognized collections versus remaining exposure.
- Daily Cashier Sales summarizes sessions, gross and responsibility-specific sales, payment methods, transactions, and to-be-paid items for the selected date and authorized branch/cashier scope.
- To Be Paid rows belong to the confirming cashier/session, including bookings entered by other
  staff or authorized delegates. Creator identity is not a report filter. Session opening date
  and owning cashier location determine scope; pending, deleted, unlinked, and contradictory
  processor/session records are excluded. Sessions with only To Be Paid entries remain in the
  report and cashier picker. Same-location cashiers do not share these rows, and outstanding
  balances stay separate from collected sales. See [confirmation ownership](CASHIER_PAYMENTS_AND_SHIFTS.md#confirmation-owns-the-to-be-paid-report)
  for historical limitations and database QA scenarios.
- Its Payments view and printed report also break collected sales down by each parcel's source → destination branch route, with sender, receiver, delivery, cash, non-cash, and total amounts. Outstanding To Be Paid is excluded from collected route sales.
- After Daily Cashier Sales loads, users can filter the returned result to Sender only, Receiver
  only, or Delivery Cashier only. Full Cashier scope loads all three modules. The post-load filter
  recalculates on-screen and printed summaries without widening server authorization or issuing a
  second report request; To Be Paid rows appear only in All or Sender views.
- Sticker Print Usage reports successful sticker-print events and copy totals by date, branch, actor, booking, tracking number, and parcel.
- Daily Parcel Audit selects non-deleted parcels created on the chosen Ghana calendar date at
  their source branch. Head office can choose a branch or all branches; branch staff are locked
  to their own branch. Receiver-to-pay and sender-paid views use the same loaded cohort. The
  receiver view can filter paid, credited, partial, or unpaid principal; either view can filter
  delivered or pending delivery. Payment status is calculated from non-voided principal payments,
  with separately identified delivery-posted principal credit; delivery uses the parcel's current
  delivered state and delivery record, never a payment timestamp. Expected receiver principal is
  the parcel's current To Be Paid balance plus recorded receiver principal payments; outstanding
  subtracts recognized delivery credit from that current balance, floored at zero. Sender
  payments and delivery fees are shown separately and are not treated as receiver collections.
  The summary's delivery rate uses delivered/displayed parcels; its cash collection rate uses
  receiver principal payments divided by receiver expected principal (credit is separate).
  Totals, summary, CSV, and print all use the displayed view. The Analytics tab uses those same
  filtered rows without an additional request. It charts receiver payment state (receiver view),
  delivery state, principal amounts in GHS, source-branch parcel counts (top seven plus other),
  and creation time in Ghana four-hour bands. Credit and cash are separate bars, and delivery
  state is not inferred from payment. Empty filtered results show no charts. Charts are on-screen
  only; CSV and print remain the detail export. This is a current-state audit of a
  creation-date cohort, not a historical as-of snapshot or a transactions-on-that-day report.
  QA: verify split, fully sender-paid, fully receiver-paid, partial, credited, voided-payment,
  delivered-but-unpaid, undelivered-but-paid, deleted, and cross-branch cases; compare CSV and
  print totals with the on-screen filtered rows; verify chart counts and GHS values against
  those same rows after switching payment view, payment status, delivery status, and branch.

## Customer Insights

On web and desktop, open the reports from **Reports → Customer Insights**. Use **Choose
filters** or **Edit filters**, then **Load report**. Cancelling leaves the displayed report
and applied filters intact. A failed refresh keeps the latest successful result, except
when authentication or permission is rejected.

**Print preview** opens the loaded report with company branding, generation time, applied
filters, summary, and all detail rows. **Print** opens the system dialog. Cancel or close
the dialog to return to the preview, where the same result can be printed again without
loading new data. The A4 copy uses a white background, repeated table headings, and rows
that stay together. A supported browser print dialog can save the copy as PDF.
Successful empty reports also print their filters and zero summary. Previews exist in the
open report session and printing does not create a saved report. The native mobile app
does not expose these reports.

### Top Customers

On web and desktop, open **Reports → Customer Insights → Top Customers**. Pick an inclusive Ghana
payment date range of 1–366 days, choose All payments, Sender payments, or Receiver payments, and load
the report. The default range is the first day of the current month through today in Ghana. Head
office users can choose a company branch or all branches. Other users are scoped to their authenticated
branch. Branch refers to the branch that recorded the payment. The report requires
`CanViewReportCustomersTop` and has no company module gate. The native mobile app has no report screen.

- Customers are ranked by gross GHS collected in the selected payment view, highest first. Name and
  customer ID break ties. Each customer appears once, with their name, telephone, payment role,
  distinct paid parcels, sender and receiver amounts, and total paid. All payments shows **Both**
  when the customer has paid in both roles. Sender and receiver views count only the selected role
  when calculating the rank, amounts, and parcel count.
- The report uses positive, non-voided, non-credit parcel payment records by payment receipt date.
  It includes principal, delivery fees, and other parcel payment components such as storage.
  Unpaid charges, credit postings and settlements from a separate customer ledger, and payments on
  deleted parcels are excluded. Multiple payment records on one parcel contribute their amounts
  but count as one paid parcel for that customer.
- Sender payments use the parcel's recorded sender. Receiver payments use the collector in the
  signed Receiver Cashier handover when the snapshot explicitly links to that payment. Other
  receiver payments use the parcel's recorded primary receiver. Each payment is assigned once.
  Historical payments may therefore be attributed to the primary receiver even when someone else
  paid. Customer names and phone numbers come from the current customer record.
- The summary shows distinct paying customers and sender, receiver, and total amounts. The same
  selection defines average paid per customer (total divided by payers), sender/receiver share
  (role collections divided by total), repeat payer rate (payers with at least two distinct paid
  parcels divided by all payers), and top-10 share (top ten ranked amounts divided by total).
- Collection growth compares with the immediately preceding range of equal length using the same
  payment role and branch. Growth is unavailable when previous collections are zero. Other ratios
  are blank when their denominator is zero.

### Inactive Customers

Choose a payment branch and an inactivity window of 30, 60, 90, or 180 days. The default is
90 days. A customer qualifies when they have made at least one eligible parcel payment in
the selected scope and their last payment falls strictly before the start of the rolling
window. Eligibility and payer attribution follow Top Customers. The list excludes deleted
customer records and shows the most inactive customers first, with their last payment
time and completed days since payment. A branch-filtered result measures activity recorded
in that branch. Head office can choose any branch in its company or all branches. Branch
users are locked to their own branch. Access requires `CanViewReportCustomersInactive`.

### Customer Overdue Balances

Filter the current company-wide balance by days overdue (all, 1–30, 31–60, 61–90, or 91+)
and optionally enter part of a customer name or telephone. The customer credit ledger is
company-scoped, including manual transactions. The report groups each customer's
positive open charges by days past due using the charge's Ghana date plus the customer's
current payment terms. Charges due today enter the report once the next Ghana day starts.
Amounts reflect linked charge adjustments and allocated payments. A band filter totals only
charges in that band. The report uses current ledger balances and terms. It requires
`CanViewReportCustomersAging` and is available alongside the existing charge-level Customer Aging report.

QA scenarios:

- Verify a customer who pays GHS 100 as sender and GHS 50 as receiver is listed once as Both with
  GHS 150. Verify separate sender and receiver views rank and total only their own payments.
- Verify multiple fees and partial payments on one parcel add to the amount and count as one paid
  parcel. Verify a signed alternate collector is counted once and earlier unlinked payments use
  the primary receiver. Check voided, zero, credit, deleted-parcel, and same-name customer cases.
- Verify payments at Ghana midnight, at the end of the last selected day, and on the next day.
  Check reversed, impossible, and overlong date ranges.
- Verify head-office company and branch filters and attempt a different branch as a branch user.
  Check missing company or branch context, missing permission, and cross-company branch IDs.
- Verify an empty result and a result with more than 50 customers. Compare the printed filters,
  ranking, and summary with the screen and check that the last screen page appears in the printout.
- Check the six Top Customers KPIs using 11 customers, split payments, and a previous period
  with different totals. Check zero denominators and a full decline from a nonzero previous period.
- Verify inactive customers with a payment exactly at the cutoff, another branch's recent payment,
  a voided recent payment, and no recorded payments. Try all four inactivity windows.
- For overdue balances, use payment terms, a partially settled charge, charge adjustments, a charge
  due today, and balances on both sides of each aging boundary. Compare filtered bucket totals and
  verify company isolation and name and phone search.
- Edit and cancel filters, then trigger a failed refresh and an authorization failure. Verify
  the applied filters in preview, print and cancel through the system dialog, then reprint the
  same loaded result. Repeat on web and desktop.

## Known Cashier Filter Defect

Daily Cashier Sales report access and cashier-option access currently use different permissions. A Delivery Supervisor who can view the report but cannot read the cashier directory may be incorrectly treated as a self-scoped cashier. The required behavior is documented in [Cashier Payments and Shifts](CASHIER_PAYMENTS_AND_SHIFTS.md): authorized supervisors must select allowed cashier types and cashiers, and a role must not be inferred to be a cashier assignment.

## Permissions and Module Gating

Reports use the underlying domain permissions rather than a single global reporting permission.

Examples:

- employee report requires `CanListEmployees`
- attendance report requires `CanListAttendance`
- leave report requires `CanListLeaveRequests`
- payroll register requires `CanReadPayrollRun`
- payroll overtime and adjustments require `CanReadPayrollInputs`
- parcel status summary requires `CanViewReportParcelsStatusSummary`
- daily cashier sales requires `CanViewReportCashierShifts`; cashier-option loading must use a compatible report-scoped authorization model
- sticker print usage requires `CanViewReportStickerPrintUsage`
- daily parcel audit requires `CanViewReportParcelsDailyAudit`

Where the report depends on a company-scoped module, module gating also applies:

- HR reports require `hr`
- payroll reports require `payroll`

## Extension Pattern

When adding a new report:

1. add the query in `src/server/features/reporting/repository.ts`
2. add the aggregation/validation in `src/server/features/reporting/service.ts`
3. expose the endpoint in `src/server/features/reporting/routes.ts`
4. add the client query to `src/features/reporting/api/reporting.api.ts`
5. add a new tab/section in `src/features/reporting/pages/reports-page.tsx`
6. reuse the shared print and CSV export model instead of creating a one-off print page unless the report is a formal document
7. update `API.md`, this document, the route-permission matrix, and a report QA scenario in the same change

Formal documents like payslips can still keep dedicated print views when the layout is materially different.

## Parcel analytics

Parcel Analytics filters open in a dialog from the page header. Apply closes the dialog
and loads analytics on the main page; closing without applying preserves the report.

The live Parcel Analytics page provides global, branch-wise, and current-status KPIs,
branch comparisons, daily booking trends, receipt-based collection aging, paginated parcel
drill-down, and CSV aggregate export. Both endpoints require
`CanViewReportParcelsStatusSummary` and enforce company/branch scope on the server.
See [Parcel Analytics](PARCEL_ANALYTICS.md) for metric definitions, filter/date semantics,
API responses, failure cases, supported clients, limitations, and validation scenarios.

Parcel Analytics currently supports aggregate CSV export; no print view is implemented.
