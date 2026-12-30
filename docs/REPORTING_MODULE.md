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
- [My Daily Sales](CASHIER_PAYMENTS_AND_SHIFTS.md#my-daily-sales) at `/cashier/my-daily-sales`
  lists the cashier’s own payments and credit issued by GMT transaction date, with separate
  rows for split payments and delivery components. Web and desktop print the full day.
  Mobile opens the same data from the cashier dashboard.
- [Home Delivery Fee Charges](REPORT_CATALOG.md) at `/reports/parcels/home-delivery-fees`: daily or
  monthly printable list of home deliveries, completed or awaiting the cashier, with fee, parcel
  amount, rider, cashier and status
- Daily Cashier Sales report
- Sticker Print Usage report

Accounting-specific financial statements remain under `/accounting/reports`.

## Shift sales and branch stock

Web and desktop have two charts and summary tables under **Insights → Statistics**.
The standalone reports add searchable registers. Switch between a statistic and its
report to keep the filters and reload the same selection. Mobile is unchanged.

| Statistics                                               | Detailed report in Insights                                                    | Detail rows                                                          |
| -------------------------------------------------------- | ------------------------------------------------------------------------------ | -------------------------------------------------------------------- |
| Cashier Shift Sales at `/reports/statistics/shift-sales` | Cashier & Shift → Cashier Shift Sales Report at `/reports/cashier/shift-sales` | Shifts, payment methods by shift and eligible Accounts confirmations |
| Branch Stock at `/reports/statistics/branch-stock`       | Parcels & Logistics → Branch Stock Report at `/reports/parcels/branch-stock`   | Individual parcels, oldest receipt first                             |

Choose a single date, month or inclusive range of up to 366 days for daily rows.
**Year** shows January through December, including empty months. Changing a filter
clears the previous results. Head office can select any company branch. Other users
stay in their branch. Neither report nor its statistics view filters by department.

### Shift sales

Select a branch and cashier location, then choose one cashier or leave
**All cashiers** selected. Cashiers without accounting access see their own sales.
The shift date follows Daily Cashier Sales, using the actual start or scheduled start
when missing. Overnight payments stay with that shift. Voids are excluded. Linked
return payments use the recorded handover session. Shifts with only outstanding
To Be Paid parcels are included. Outstanding amounts are separate from gross sales.
The report shows sender and receiver sales, delivery fees and principal received,
and cash, MTN, Telecel, AirtelTigo and credit totals.

With accounting access and the Accounting module enabled, **Confirmed by Accounts**
shows counted cash and mobile money on confirmed or posted daily records by confirmation
date. Drafts and closing drawer balances contribute nothing. An em dash means no
confirmation and differs from a recorded zero. A confirmation is counted once even
when the cashier worked several shifts. **Without cashier** shows branch or location
confirmations separately because they may overlap cashier records. They drop out when
filtering by cashier. A sales total and a confirmation can cover different
dates and payment methods, so their difference is not a verified shortage.

### Branch stock

Select a destination branch and pickup location. Both views include all receiving
offices at matching locations. The register, CSV and printout show pickup location and omit Office.
**All received** counts non-deleted parcels by receipt timestamp and shows how many
are still waiting. **Awaiting pickup now** includes arrived, customer contacted and
awaiting pickup statuses. **Through date** includes every earlier receipt still waiting,
grouped by receipt month. For example, choose Kumasi and November 30 to find uncollected
parcels received before December, including previous years. Later collections disappear
from this list. It does not reconstruct historical shelf balances. The register includes
booking and tracking references, description, route, pickup point, receiver, current
status and calendar days since receipt.

### Branch Stock by Status Report

Under Insights → Parcels & Logistics, open **Branch Stock by Status Report**
(`/reports/parcels/branch-stock-by-status`). This dedicated page on web and desktop
uses the Branch Stock permission and branch scope. Native mobile is unchanged.

It defaults to the current month, **All received** and **All statuses**. Choose a
single receipt date, inclusive range of up to 366 days, month, year or through date.
Filter by destination branch, pickup location, parcel selection and one current status.
Only received, non-deleted parcels qualify. A status without matching receipts returns
an empty result. Status describes the parcel today, even for past receipt periods.

**Awaiting pickup now** limits the status choices to Arrived at destination,
Customer contacted and Awaiting pickup. Switching to this selection clears an
incompatible status. On this page, Through date keeps both parcel selections available.
The standard Branch Stock views still restrict Through date to uncollected stock.

Status counts cover every matching row and precede the receipt periods and parcel
register. CSV and print include the status selection and totals. For QA, compare all
statuses with individual totals, check that a delivered parcel appears through its
receipt date, then switch to waiting parcels. Verify the status clears, the delivered
parcel disappears and paging leaves totals unchanged.

### Output and QA

CSV and A4 printing use the same filters, totals and tables. Detail registers use
batches of 1,000 rows each. Search, print and CSV cover the current batch. Period totals
cover all matches. Use **Next** for subsequent batches. An incomplete or reversed range
cannot run. Failed requests offer Retry. Empty results disable print and export.

- Compare two shifts for one cashier with Daily Cashier Sales, then select all cashiers.
  Check split methods, overnight payments, voids, outstanding parcels and a single confirmation.
- Compare a missing confirmation, draft, confirmed zero and unassigned branch record.
  Verify that a viewer without accounting access receives no confirmation details.
- Compare a leap February and a full year. Check the final second of November, midnight
  on December 1, a later pickup, a deleted parcel and a missing receipt timestamp.
- Switch between statistics and detail for both reports. Verify Department is absent
  from the form, CSV and print filters. For stock, verify Receiving office is also absent
  and parcels from two offices at the same location appear together. Check that the
  register, CSV and printout retain Location and omit Office.
- Verify branch isolation, CSV and A4 filters,
  all twelve months and unchanged totals when paging past 1,000 matches.

## In-transit incoming and outgoing

In Insights → Statistics, open In-Transit Incoming or Outgoing Statistics. The matching
register is under Parcels & Logistics. Switching views keeps the filters and reloads
a previously run selection. Web and desktop use the same views. No native mobile screen
was added.

- Incoming fixes the destination to the active branch. Outgoing fixes the origin.
  Head office may choose either or both branches. Pickup locations follow the destination.
- The default **Through date** shows parcels still in transit today that were dispatched
  on or before the selected date, grouped by dispatch month. This is a current backlog.
- Select a date, month, range of 1–366 days or year to choose **All dispatched** or
  **Still in transit**. Year includes all twelve months. Other bounded periods show days.
  Changing filters clears results. Incomplete or reversed ranges block loading.
- Assignment to the active consignment starts transit. A detached parcel uses its latest
  recorded in-transit destination change or forwarding time. The parcel's original source
  and current destination define the route. Deleted parcels and parcels without either
  dispatch record are excluded. Each parcel counts once.
- Received counts dispatches with a receipt timestamp, even if received later. Still in
  transit requires current in-transit status and no receipt. Other statuses without a
  receipt count only in all dispatched. Transit hours and whole days stop at receipt.
  Over 48 hours counts only open journeys strictly longer than 48 hours.
- Charts and totals cover all matching dispatches. Detail shows oldest first with dates,
  duration, consignment, booking, tracking, description, route, pickup location, receiver,
  status and charge. CSV and print include the selected 1,000-row batch and full totals.

QA: Compare both directions for one route. Change destination and verify pickup resets.
Check a dispatch just before midnight received the next day, a forwarded parcel and
a deleted parcel. Compare the chart, register, CSV and print, including an empty month.
Verify branch isolation and denial of the opposite direction without its grant.

## Report page layout (design system v2)

Every live report route uses the report template from `@/shared/layout` (`ReportPage`, see
[PAGE_LAYOUTS.md](PAGE_LAYOUTS.md)), except the audit reports, which use the list template with
Export CSV and Print in the header (section "Audit reports"). Order on the page:

1. `PageHeader`: title, one-line description, **Export CSV** and **Print** (and, on the `/reports`
   hub only, **Open accounting reports**).
2. Parameters card: the report's filters and **Load report**. Nothing is requested until Load report;
   changing a filter afterwards enables Load report again and does not refetch on its own.
3. Until the first load: the prompt "Choose the parameters and run the report."
4. After loading: `SummaryStrip` key figures, then one shared table per section.
5. A failed load shows the in-page error panel (`PageError`) with the API message and **Retry**
   (Retry refetches the loaded parameters). The API toast still appears as before.
6. Empty results show the table's empty state with the report's existing empty message.

No endpoint, parameter, figure, permission or print document changed. Web and desktop only (the
mobile app has no report pages).

### Reports Center (`/reports` and 19 single-report routes)

Code: `src/features/reporting/reports-center/`. Route pages render `ReportsPage` (unchanged
`initialReport` / `standalone` props).

- `hooks/use-report-access.ts` — which reports the user may run (same permissions as before).
- `hooks/use-report-filters.ts` — active report, parameter values, the loaded parameters.
- `hooks/use-report-options.ts` — branches, departments, employees, cycles, customers, riders.
- `hooks/reports/*` — one hook per report: query (same arguments and skip rules), title, filter
  labels for print, summary, sections. `report-registry.ts` maps report key to hook; the page
  mounts one report at a time.
- `components/reports-center/*` — `ReportsPage`, the active report on `ReportPage`, parameters,
  the report picker (hub only; a dropdown replaces the old tab row), and the section table.
- `utils/report-table.ts` — screen columns from a section's `groups` and numeric sort values.

Each section is a `ClientDataTable` (search over every cell of the section, sorting, paging
10/20/50/100, column chooser). Grouped columns show the listed fields as labelled lines
(`StackedCell`) and sort by the first one; amounts and counts sort as numbers. **CSV export and
print keep every original column, ungrouped**; CSV exports the last section, as before. The row
number column of the old tables is gone (it was not data).

| Route(s)                                                   | Report                                | Parameters                                              | Columns (groups in brackets)                                                                                                                                                                                                                  |
| ---------------------------------------------------------- | ------------------------------------- | ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/reports/hr/master-list`                                  | Employee Master                       | Search, Branch, Department, Status                      | Employee [Name, Employee #, Department, Job Title] · Branch · Status · Employment [Type, User Account]                                                                                                                                        |
| `/reports/attendance/daily`                                | Attendance Register                   | Employee, Branch, Date range                            | Date · Employee · Place [Branch, Location] · Status · Time [Check in, Check out, Worked]                                                                                                                                                      |
| `/reports/leave/requests`                                  | Leave Requests                        | Employee, Status, Date range                            | Employee · Leave [Leave Type, Paid] · Period [Date From, Date To, Days] · Approval [Final Status, Manager]                                                                                                                                    |
| `/reports/payroll/register-employee`                       | Payroll Register                      | Payroll cycle (required)                                | Employee [Employee, Employee #, Department] · Branch · Pay [Base Pay, Gross Pay, Deductions] · Net Pay                                                                                                                                        |
| `/reports/payroll/overtime`                                | Payroll Overtime                      | Payroll cycle                                           | Employee [Employee, Department] · Branch · Overtime [Minutes, Rate / Hour, Multiplier] · Approval · Created                                                                                                                                   |
| `/reports/payroll/earnings`, `/reports/payroll/deductions` | Payroll Adjustments                   | Payroll cycle                                           | Employee [Employee, Branch] · Item [Name, Code, Type] · Amount · Approval · Created                                                                                                                                                           |
| `/reports/payroll/journal-posting`                         | Payroll Journal Reconciliation        | Payroll cycle                                           | Summary (flat) · Journal Account Summary: Account [Account Name, Account Code] · Debit · Credit · Journal Lines: Date · Entry [Account, Branch, Description] · Debit · Credit                                                                 |
| `/reports/customers/statement`                             | Customer Statement                    | Customer (required), Date range                         | Timestamp · Entry [Type, Direction, Notes] · Booking · Amount                                                                                                                                                                                 |
| `/reports/customers/credit-summary`                        | Credit Exposure                       | Aging bucket                                            | Customer [Customer, Telephone, Credit Limit] · Outstanding · Aging [Current, 1-30, 31-60, 61-90, 91+]                                                                                                                                         |
| `/reports/customers/aging`                                 | Customer Credit Aging Detail          | Customer, Aging bucket, Date range                      | Charge Date · Customer [Customer, Telephone] · Item [Source, Reference] · Age [Bucket, Age (days)] · Amounts [Charge, Allocated] · Outstanding                                                                                                |
| `/reports/parcels/register`                                | Parcel Status Summary                 | Branch, Date range                                      | Status Breakdown (flat) · Parcel Detail: Booking · Status · Route [Source, Destination] · Customer [Receiver, Sender] · Created                                                                                                               |
| `/reports/parcels/delivered`                               | Delivery Performance                  | Destination branch, Rider, Delivery cashier, Date range | Status Summary (flat) · Delivery Detail: Created · Booking · Delivery [Rider, Delivery cashier, Destination, Receiver] · Status [Delivery Status, Parcel Status] · Amounts [Fee, Paid] · Delivered At                                         |
| `/reports/cashier/revenue`                                 | Shift Revenue                         | Branch, Date range                                      | Cashier [Cashier, Branch] · Shift [Shift Type, Scheduled Start] · Status · Transactions · Amounts [Gross, Net, Tax]                                                                                                                           |
| `/reports/branch/profit-summary`                           | Branch Profitability                  | Branch, Date range                                      | Branch · Income · Expense · Net Profit · Ledger Lines (flat: single amounts)                                                                                                                                                                  |
| `/reports/transfers/pending`                               | To-Be-Paid Outstanding                | Source branch, Destination branch, Date range           | Booking · Status · Route [Source, Destination] · Receiver · Amounts [Planned, Paid] · Outstanding                                                                                                                                             |
| `/reports/transfers/acknowledged`                          | To-Be-Paid Collections Reconciliation | Source branch, Destination branch, Date range           | Booking · Status · Route · Receiver · Amounts [Planned, Collected, Credited, Recognized] · Outstanding · Variance                                                                                                                             |
| `/reports/cash/daily-confirmation`                         | Daily Cash Confirmations              | Branch, Status, Date range                              | Date · Place [Branch, Location] · Staff [Cashier, Accountant] · Amounts [Expected, Counted, Shortage, Overage] · Status                                                                                                                       |
| `/reports/expenses/by-category`                            | Expense by Category                   | Branch, Status, Date range                              | Category Summary: Category [Category, Code, Ledger Account] · Requests · Total · Amounts [Approved, Paid, Posted] · Expense Detail: Requested [Created, Requested By, Branch] · Expense [Category, Purpose, Funding Source] · Amount · Status |
| `/reports` (hub only)                                      | Sticker Print Usage                   | Branch, Date range                                      | Daily Totals, By Branch (flat) · Print Detail: Parcel [Booking, Tracking] · Branch · Copies · Printed [Printed at, Printed by]                                                                                                                |
| `/reports` (hub only)                                      | Storage Waivers (Accounting)          | Branch, Date range                                      | Waiver [Waived At, Waived By, Reason] · Booking · Destination · Amount · Posting [Journal Entry, Posted At]                                                                                                                                   |

The hub (`/reports`) offers every report the user may run in a **Report** dropdown, with the chosen
report's description beside it. A user with none of the report permissions sees a header saying so.

### Other report routes

| Route(s)                                                         | Code                                                          | Layout and columns                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ---------------------------------------------------------------- | ------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/reports/cashier/shifts` (Daily Cashier Sales)                  | `src/features/reporting/components/daily-cashier-sales/`      | `ReportPage`; parameters (session date, branch, location, cashier type, cashier) + Load report; Print in the header. After load: module breakdown filter, three `SummaryStrip`s (sales, delivery cashier collections when present, payment mix), Sales by Route (Route [Source, Destination] · Payments · Collected [Sender, Receiver, Delivery] · Payment [Cash, Non-cash] · Total), then tabs Payments (Payment Time · Booking · Route · Parcel [Details, Content] · Customer [Payer, Telephone, Who paid] · Method · Amount Paid, with To Be Paid / Delivery Fee lines for grouped delivery cashier payments) and To Be Paid (Created Time · Booking · Parcel · Customer [Sender, Telephone, Receiver, Telephone] · To Be Paid). Error panel with Retry. |
| `/reports/parcels/analytics`                                     | `src/features/reporting/parcel-analytics/`                    | `ReportPage`; parameters card holds the Filters dialog button and the applied scope; Export CSV and Print in the header; summary strip of the 10 KPIs. Status breakdown: Status · Parcels (opens parcels) · Share · Amounts [Charges, Receiver outstanding] · Average booking age · Uncollected 7+ days. Branch comparison: Branch · Total · Completion · Amounts · Uncollected 7+ days · one count per status. Matching parcels: Booking [Booking, Tracking] · Status · Route [Origin, Destination] · Booked on · Amounts, with Previous page / Next page (server pages of 50).                                                                                                                                                                            |
| `/reports/parcels/daily-audit`                                   | `src/features/reporting/daily-parcel-audit/`                  | `ReportPage` (already converted earlier); Load report, View summary, Export CSV and Print in the header.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `/reports/leave/calendar`                                        | `src/features/hr/components/leave-calendar/`                  | Work page, not a table report: `PageShell` + `PageHeader`, then the leave request form, the two-week grid and leave swaps. A failed calendar load shows the error panel with Retry. Logic in `use-leave-calendar.ts`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `/reports/financial/*` (9) and `/reports/branch/monthly-summary` | `src/features/accounting/components/accounting-report-route/` | `ReportPage`; Export CSV and Print in the header; branch, location, account (statement reports) and dates + Load report in the parameters card; error panel with Retry for the report's query. Result tables are the accounting shared tables (see the accounting docs).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `/reports/consignments/receiving`                                | `src/features/operations/parcel/`                             | Branch Receiving Manifest, a parcel operations list on the list template (see `docs/PARCEL_OPERATIONS.md`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `/reports/audit/*` (6)                                           | `src/features/audit/`                                         | See "Audit reports".                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |

The former 63 "coming soon" report routes (owner decision D-12) are now the report catalog: 61
built, `/reports/attendance/checkin-checkout` redirected to Daily Attendance, and
`/reports/cashier/variance` built on 2026-12-10 from the expected balance and variance that shift
close now records. Routes, layouts,
endpoint and QA: [Report Catalog](REPORT_CATALOG.md).

### Report layout QA

1. Open each route above: the header shows the title, description, Export CSV and Print; the
   parameters card shows the listed parameters; before Load report the page shows the run prompt
   and Export/Print are disabled.
2. Load report: the summary strip and tables match the figures of the previous release for the
   same parameters (same endpoint and arguments; check one report per area).
3. Change a parameter: Load report becomes enabled; the results do not change until it is pressed.
4. Payroll reports and Customer Statement: without a cycle / customer the table shows the
   "Select a …" empty message and no request is sent.
5. Grouped cells: each line shows its label; missing values show `-`. Sort a money column (e.g.
   Outstanding) and confirm numeric order.
6. Section search narrows rows; Reset clears it. Column chooser hides and restores columns.
7. Export CSV downloads the last section with all original columns (ungrouped); Print shows the
   same print document as before with every column.
8. Stop the API (or use a failing filter) and Load: the error panel shows the message; Retry
   refetches.
9. `/reports` hub: the Report dropdown lists only permitted reports; switching keeps the chosen
   parameters but asks for Load report again; Open accounting reports goes to
   `/accounting/reports`.
10. Daily Cashier Sales: module breakdown filter narrows summary and tables without a new request;
    Print prints the active tab.
11. Parcel Analytics: Filters → Apply loads; counts open Matching parcels; Previous/Next page step
    through server pages; Export CSV still downloads the aggregate CSV.
12. Narrow the window to phone width: tables scroll inside their card; header and actions stay
    visible.

## Delivery Performance

On web and desktop, open **Delivered Parcels** or choose **Delivery Performance** in
Reports Center. Select a creation date range and optionally a destination branch, rider
and delivery cashier. **Load report** applies all selected filters together. Changing the
branch clears both people and narrows their lists to active accounts assigned there.
Head office can choose any active company branch. Branch users see their own branch only.
The mobile app has no changes.

- **Rider** lists active rider accounts and matches the rider assigned to each delivery.
- **Delivery cashier** lists active cashier accounts with the Delivery assignment. It matches
  the person who finalized the delivery. A rider handover awaiting cashier confirmation
  has no delivery cashier. Older completed deliveries use one non-voided delivery payment,
  preferring the delivery fee. Split payments never duplicate the delivery.
- **Delivered** counts both `DELIVERED_AT_HOME` and legacy `DELIVERED`. The dashboard's
  out-for-delivery count includes `DISPATCHED` and legacy `OUT_FOR_DELIVERY`.
- Delivery Detail, CSV and print show both names. Editing filters leaves the loaded results
  and their print labels unchanged until the next load. If filter choices fail to load,
  use **Retry**. A valid combination with no matches returns an empty report and zero totals.

For QA, use a head-office auditor with report access and no user or branch directory grants.
Check that invited users, sending cashiers and other staff stay out of the lists. Load each
person separately and together, change the destination and verify both choices reset.
Compare a pending handover and a finalized split payment across the table, CSV and print.

- Switch between statistics and detail for both reports. Verify Department is absent
  from the form, CSV and print filters. Verify branch isolation and retry after a failed options request.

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
The web page `/reports/audit/evidence` (menu: Audit & Compliance Reports > External Audit
Evidence) opens these and the operational audit reports on one screen.
See [External audit evidence](AUDIT_EVIDENCE.md) for calculations and QA scenarios.

## Operational audit reports

The APIs under `/v1/reports/audit/operations/*` expose parcel lifecycle, consignment
receiving, internal transfers, discrepancies, and parcel reconciliation cases.
They provide filtered control totals and CSV evidence for tracing individual parcels
and custody exceptions. See [Operational audit reports](AUDIT_EVIDENCE.md#operational-audit-reports).

## Names and business references

On web and desktop, tables, printouts and downloads use staff and branch names and business
references such as booking codes and receipt numbers. Missing names display as a dash or a
blank. Internal keys still distinguish records with identical names and support exact filters.
Audit history prefers a recorded name or code, then a same-company record label. The By entity
filter still accepts an exact entity ID. Historical text can contain embedded UUIDs or CUIDs.
The report formatter replaces those tokens with a dash without modifying stored records.

For QA, compare screen, CSV and print with a missing branch, two branches named alike and a
credit charge linked to a booking. Verify separate totals, the booking reference and no key
fallback. Check payroll batch descriptions, storage waiver posting status, analytics filter
names and audit messages containing an old record key. See [audit evidence](AUDIT_EVIDENCE.md)
for register pagination, scrolling and printing.

## Print and Export Pattern

Operational reports use a shared frontend print/export pattern:

- report filters are rendered on the page
- Export CSV saves the whole report, not only the visible table (see the standard below)
- the printable document is rendered through a hidden shared print component
- printing is handled by `react-to-print` (or the desktop print bridge)

Core frontend files:

- `src/features/reporting/reports-center/` — Reports Center hub and the single-report routes (see "Report page layout" below)
- `src/features/reporting/components/printable-report-document.tsx` — shared print document
- `src/features/reporting/components/printable-report-layout.ts` — print CSS, orientation and numeric columns
- `src/shared/export/` — the shared CSV builder, filename and download helpers
- `src/features/reporting/api/reporting.api.ts` — report queries

### Export and print standard

Every CSV built in the browser goes through `src/shared/export` (`buildCsv`, `downloadCsvDocument`):

- UTF-8 with a byte order mark and CRLF line ends, so Excel opens names and the cedi sign correctly.
- Formula guard: text that starts with `=`, `+`, `-`, `@`, tab or carriage return is written with a
  leading `'` so a spreadsheet does not run it. Plain numbers such as `-20` are not changed.
- The file starts with the report title, then Company, Period (or filters), Generated at and
  Generated by, then a blank line.
- Reports Center and accounting exports contain the summary figures (as a Summary section) and every
  table, each under its heading, separated by a blank line.
- Amount and count columns are written as plain numbers (`1234.5`, not `GHS 1,234.50`). A column
  whose values were all cedi amounts gets `(GHS)` added to its heading. A column is only converted
  when every filled cell is numeric; `-` becomes an empty cell.
- File names are `report-name-YYYY-MM-DD-to-YYYY-MM-DD.csv` for a period, otherwise
  `report-name-YYYY-MM-DD.csv` with the generation date.

Users of the shared helper: Reports Center (`report-csv.ts`), accounting reports
(`accounting-report-route/utils/report-export.ts`), the dashboard `downloadCsv` (dashboard,
WhatsApp spend, audit logs, fleet), daily parcel audit and parcel analytics.
**Exception:** the payroll bank file (`payroll/utils/payroll-bank-export.ts`) keeps the layout the
bank specifies and is not changed by this standard. The external audit evidence CSV is built on the
server (5,000-row limit, its own formula guard); the web page adds the byte order mark and the
dated file name when saving it.

Printing (`PrintableReportDocument` and the accounting print HTML):

- Each page shows the report title bottom left and "Page n of m" bottom right (Chromium and the
  desktop app; browsers without CSS page margin boxes omit the footer).
- The header shows company, title, filters and "Generated: date by user".
- Reports Center prints its summary figures as a table before the sections.
- Column headings repeat at the top of every printed page and rows are not split across pages.
- A report with a table of 8 or more columns prints landscape; narrower reports print portrait.
- Numeric columns (every filled cell a number or amount) are right-aligned with tabular figures.
- Accounting print HTML escapes every title, heading and cell, and the footer title uses CSS
  escapes, so report text cannot inject markup.

On screen, report tables right-align columns that are entirely numeric (`meta.align: 'right'`, see
[Data tables](DATATABLE.md#writing-columns)).

### Export and print QA

1. Export a Reports Center report with a summary and two tables. Open it in Excel: the title,
   Company, Generated at and by, filters, Summary and both tables appear; amounts sum; the cedi sign
   and accented names display correctly.
2. Export a report containing a customer name such as `=1+1` or `@cmd`; the cell shows the text,
   not a formula result. A negative amount stays a number.
3. Export an accounting report for 1 to 10 December; the file is named
   `...-2026-12-01-to-2026-12-10.csv` and shows the period.
4. Print a report with 8 or more columns: landscape, headings on every page, "Page n of m" and the
   title in the footer, amounts right-aligned.
5. Print an accounting report whose title or a cell contains `<b>`; it prints as text.
6. Export the payroll bank file; its layout is unchanged.

### Tests

- `src/shared/export/csv.test.ts` — escaping, formula guard, numbers, document layout, filenames.
- `src/features/reporting/reports-center/utils/report-csv.test.ts` — summary first, every section.
- `src/features/reporting/components/printable-report-layout.test.ts` — orientation, numeric
  columns, page CSS and footer escaping.
- `src/features/accounting/components/accounting-report-route/utils/report-export.test.ts` — HTML
  escaping, right-aligned amounts, period and generated by.
- `src/shared/datatable/lib/column-align.test.ts` — on-screen right alignment.
- `src/features/reporting/customer-performance/components/customer-performance/customer-performance-print.test.tsx` — landscape
  print with page numbers.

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
- `GET /v1/reports/tobepaid-outstanding` (needs `CanViewReportCashToBePaidOutstanding`)
- `GET /v1/reports/tobepaid-collections-reconciliation` (needs `CanViewReportCashToBePaidCollectionsReconciliation`; before 2026-12-10 the server checked these two permissions the other way round)
- `GET /v1/reports/parcel-status-summary`
- `GET /v1/reports/delivery-performance`
- `GET /v1/reports/delivery-performance/options`
- `GET /v1/reports/daily-cashier-sales`
- `GET /v1/reports/daily-cashier-sales/cashiers`
- `GET /v1/reports/daily-cashier-sales/options`
- `GET /v1/reports/accounting/storage-waivers`
- `GET /v1/reports/sticker-print-usage`
- `GET /v1/reports/daily-parcel-audit`
- `GET /v1/reports/catalog/<key>` — the catalog reports, each with its own permission (see [Report Catalog](REPORT_CATALOG.md))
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
- Daily Parcel Audit uses the shared report page (filters panel, summary strip, Load report /
  View summary / Export CSV / Print in the header) and the shared client table (25 rows per page).
  Grouped, labelled cells (`docs/DATATABLE.md`): **Reference** (Booking, Tracking), **Customer**
  (Receiver, Telephone), **Parcel** (Details, Content), Branch, **Amounts** (Charge, then Sender paid,
  or Receiver paid, Credit, Due in the receiver view), **Status** (Receiver payment, Delivery) and
  **Staff** (Officer, Cashier). Before a report is loaded the page shows "Choose the parameters and
  run the report"; a load error shows the shared error with Retry in place of the results. Data,
  filters, CSV, print and totals are unchanged. Test: run the report for both views and check each
  group, sorting by Reference/Amounts/Status, CSV and print.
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

## Audit reports

Routes `/reports/audit/{user,module,entity,suspicious,deleted,roles}`. Permissions are in
`docs/permissions/ROUTE_PERMISSION_REPORTS.md` and are unchanged. All six read
`GET /audit/logs` (server paged, page size 20) with the same filter keys as before: `actorUserId`,
`entityType`, `entityId`, `action`, `from` (`yyyy-MM-ddT00:00:00.000`), `to`
(`yyyy-MM-ddT23:59:59.999`).

Code: `src/features/audit/` (`components/audit-reports/*`, the shared layout in
`components/audit-report-page/`, `hooks/use-audit-log-report.ts`, `hooks/use-audit-log-columns.tsx`).
The route files are one-line re-exports.

Layout (shared list page): the header holds Export CSV (current page of rows) and Print, the KPI
row (events, users, modules, high-risk) sits above the table, and search, filters and From/To
dates are in the table toolbar with a Reset button.

| Report             | Filters                                                 | Columns                                                                          |
| ------------------ | ------------------------------------------------------- | -------------------------------------------------------------------------------- |
| By user            | User                                                    | Recorded (At, By) · Record (Module, Reference) · Event (Action, Message)         |
| By module          | Module                                                  | Recorded (At, By) · Record (Module, Reference) · Event (Action, Message)         |
| By entity          | Module, Entity ID                                       | Recorded (At, By) · Record (Module, Reference) · Event (Action, Message)         |
| Suspicious changes | Signal type (sent as an extra search keyword)           | Recorded (At, By) · Record (Module, Reference) · Event (Action, Signal, Message) |
| Role permissions   | fixed `entityType=role`                                 | Recorded (At, Changed by) · Role (Name) · Event (Action, Permissions, Message)   |
| Deleted parcels    | fixed `entityType=parcel`, `action=PARCEL_SOFT_DELETED` | Parcel (Booking, Tracking) · Deletion (Reason, Payments) · Deleted At            |

The deleted-parcels report has no KPI row or export, as before. The reports no longer send the
initial `createdAt desc` sort; the old table dropped it right after mount, so the order shown is the
server default as before. Search waits 300 ms after typing stops.

QA:

1. Each report loads 20 rows and pages; the dates narrow results to whole days.
2. Each filter and Reset change the request as listed above.
3. Export CSV downloads the rows on screen; Print opens the print dialog.
4. Suspicious changes with "Failed attempts" sends `search=failed` (or `<typed text> failed`).
5. Grouped cells show a dash for missing names, references and messages.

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

## Daily Cashier Sales Access

`CanViewReportCashierShifts` is enough for auditors, supervisors and other staff to choose the
location, cashier type and cashier. No accounting, branch or location directory grant is needed.
See [Cashier Payments and Shifts](CASHIER_PAYMENTS_AND_SHIFTS.md#daily-cashier-sales-report)
for the full rules and QA scenarios.

## Permissions and Module Gating

Reports use the underlying domain permissions rather than a single global reporting permission.

Examples:

- employee report requires `CanListEmployees`
- attendance report requires `CanListAttendance`
- leave report requires `CanListLeaveRequests`
- payroll register requires `CanReadPayrollRun`
- payroll overtime and adjustments require `CanReadPayrollInputs`
- parcel status summary requires `CanViewReportParcelsStatusSummary`
- daily cashier sales requires `CanViewReportCashierShifts`; its branch, location and cashier options use the same grant
- sticker print usage requires `CanViewReportStickerPrintUsage`
- daily parcel audit requires `CanViewReportParcelsDailyAudit`

Where the report depends on a company-scoped module, module gating also applies:

- HR reports require `hr`
- payroll reports require `payroll`

## Extension Pattern

A report that is a single read-only query with a table view belongs in the report catalog: add
its SQL to `src/server/features/reporting/report-catalog/areas/`, its definition to
`reports-center/catalog/`, and its key to `types/catalog-report-key.ts` (see
[Report Catalog](REPORT_CATALOG.md)). For a report that needs service logic:

1. add the query in `src/server/features/reporting/repository.ts`
2. add the aggregation/validation in `src/server/features/reporting/service.ts`
3. expose the endpoint in `src/server/features/reporting/routes.ts`
4. add the client query to `src/features/reporting/api/reporting.api.ts`
5. add a report hook in `src/features/reporting/reports-center/hooks/reports/` (query + title, filters, summary, sections with column `groups`), register it in `report-registry.ts`, add its parameters to `utils/report-filter-fields.ts` and its label to `utils/report-labels.ts`
6. reuse the shared print and CSV export model instead of creating a one-off print page unless the report is a formal document
7. update `API.md`, this document, the route-permission matrix, and a report QA scenario in the same change

Formal documents like payslips can still keep dedicated print views when the layout is materially different.

## Parcel analytics

Parcel Analytics filters open in a dialog from the Filters button in the parameters card. Apply closes the dialog
and loads analytics on the main page; closing without applying preserves the report.

The live Parcel Analytics page provides global, branch-wise, and current-status KPIs,
branch comparisons, daily booking trends, receipt-based collection aging, paginated parcel
drill-down, and CSV aggregate export. Both endpoints require
`CanViewReportParcelsStatusSummary` and enforce company/branch scope on the server.
See [Parcel Analytics](PARCEL_ANALYTICS.md) for metric definitions, filter/date semantics,
API responses, failure cases, supported clients, limitations, and validation scenarios.

Parcel Analytics supports aggregate CSV export. Print uses the browser's print of the page (no dedicated print document).
