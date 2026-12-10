# Report Catalog

The report catalog holds the 61 single reports that replaced the "coming soon" report routes
(owner decision D-12, built 2026-12-10). Each reads recorded data through one read-only server
endpoint and opens in the Reports Center on the `ReportPage` template (shared grouped table,
summary strip, CSV export and print). The other live reports are described in
[Reporting](REPORTING_MODULE.md).

Of the 63 former placeholder routes:

- **62 built** (table below; Cashier Variance added 2026-12-10 once shift close started recording the expected balance).
- **1 redirected:** `/reports/attendance/checkin-checkout` opens `/reports/attendance/daily`. The
  Daily Attendance register already lists each record's check-in, check-out and worked time, so a
  separate report would only copy it.
- **Cashier Variance** (`/reports/cashier/variance`, key `cashier-variance`,
  `CanViewReportCashierVariance`): closed shifts in the range with Opening, Expected, Counted and
  Variance. Since 2026-12-10 closing a cashier session stores
  `cashier_sessions_enhanced.expected_closing_balance_psw` (opening balance + the cashier's
  non-voided cash payments at the session's branch between the session start and its close) and
  `variance_psw` (counted closing − expected; negative is a shortage). A close without a counted
  balance stores no variance. Shifts closed before this change have no stored values, so the report
  computes them the same way. Daily cash confirmations stay in Cash Variance, Shortage and Overage.

## Server

`GET /v1/reports/catalog/<key>` (`src/server/features/reporting/report-catalog/`).

- **Registration:** `registry.ts` lists every report (`areas/<area>.ts`); `routes.ts` registers one
  GET per key under the `/reports` group. Each report declares its permission, optional company
  module, whether it is dated, its required parameters and its SQL.
- **Authorization:** signed-in user, then the report's module (`hr`, `payroll` or `accounting`
  where set), then the report's own `CanViewReport…` permission. Missing auth → 401, missing
  permission or module → 403.
- **Scope** (`scope.ts`): always the user's company. Head office may pass `branchId` (or none for
  all branches); every other user is locked to their own branch whatever `branchId` says, and a
  user without a branch gets 403. Optional `departmentId`, `employeeId`, `customerId`,
  `payrollCycleId`.
- **Dates:** dated reports require `from` and `to` (`YYYY-MM-DD`, inclusive UTC days, 1–366
  days); a missing, invalid or reversed range → 400. Undated reports ignore them.
- **Required parameters:** payroll reports need `payrollCycleId` (payslip also `employeeId`), the
  employee profile needs `employeeId`; a missing one → 400.
- **Execution** (`run.ts`): heavy-read pool, one read-only transaction with a 20 s statement
  timeout. At most 5,000 rows are returned; `truncated: true` says more matched.
- **Response:** `{ generatedAt, truncated, rowLimit, rows }`; row fields per report are the
  `*Row` types in the client definition files.
- **Payroll** reports read the cycle's latest payroll run. Payment schedules (bank, mobile money,
  cash) group employees by `employees.payment_method`.
- **Masking:** bank account numbers show only the last four digits.

## Client

- `src/features/reporting/api/report-catalog.api.ts` — `useGetCatalogReportQuery({ key, params })`.
- `src/features/reporting/reports-center/catalog/` — one definition per report (`<area>-catalog.ts`):
  label, description, permission, parameters, required parameters, and `build(rows)` returning the
  summary strip and table sections (columns and column groups). `use-catalog-report.ts` is the one
  hook all catalog reports share; `catalog-params.ts` turns the chosen parameters into the query.
- Route pages are thin: `<ReportsPage initialReport="<key>" standalone />`.
- The query is not sent until every required parameter is chosen (the table shows the
  report's "Select …" message). When the server truncates, the summary shows "Rows shown: First
  5,000".
- Export CSV downloads the last section with all its columns; Print prints every section.
- The customer parameter lists the first 100 customers (the shared customer picker limit).
- **Navigation:** the sidebar shows a report URL only when it is listed in
  `src/shared/navigation/report-availability.ts`. Since 2026-12-10 it lists the 61 catalog
  routes, Cashier Variance, Leave Calendar and Daily Parcel Audit, so all of them appear in the
  sidebar (102 report links). Check-in/out redirects to Daily Attendance and stays hidden.
  `src/shared/navigation/routes.test.ts` pins the menu at 306 URLs.

## Reports

`*` = required. Layout lists each section as `Section: columns`.

| Route                                  | Report                        | Key                           | Permission                               | Module     | Parameters                         | Layout                                                                                                                                                                                                                |
| -------------------------------------- | ----------------------------- | ----------------------------- | ---------------------------------------- | ---------- | ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/reports/hr/by-department`            | Employee by Department        | `hr-by-department`            | `CanViewReportHrByDepartment`            | hr         | Branch, Department                 | Department Summary: Department · Employees · Active · Share / Employees: Department · Name · Employee # · Job Title · Branch · Status                                                                                 |
| `/reports/hr/by-job-title`             | Employee by Job Title         | `hr-by-job-title`             | `CanViewReportHrByJobTitle`              | hr         | Branch, Department                 | Job Title Summary: Job Title · Employees · Active · Share / Employees: Job Title · Name · Employee # · Department · Branch · Status                                                                                   |
| `/reports/hr/by-status`                | Employee by Status            | `hr-by-status`                | `CanViewReportHrByStatus`                | hr         | Branch, Department                 | Status Summary: Status · Employees · Active · Share / Employees: Status · Name · Employee # · Job Title · Department · Branch · Type                                                                                  |
| `/reports/hr/contact-list`             | Employee Contact List         | `hr-contact-list`             | `CanViewReportHrContactList`             | hr         | Branch, Department                 | Contacts: Name · Employee # · Phone · Alternate Phone · Email · Department · Branch                                                                                                                                   |
| `/reports/hr/hierarchy`                | Manager-Subordinate           | `hr-hierarchy`                | `CanViewReportHrHierarchy`               | hr         | Branch, Department                 | Managers: Manager · Direct Reports / Reporting Lines: Manager · Manager # · Name · Employee # · Job Title · Department · Branch                                                                                       |
| `/reports/hr/new-hires`                | New Hires                     | `hr-new-hires`                | `CanViewReportHrNewHires`                | hr         | Branch, Department, Date range \*  | New Hires: Hire Date · Status · Name · Employee # · Job Title · Department · Branch · Type                                                                                                                            |
| `/reports/hr/confirmed`                | Confirmed Employees           | `hr-confirmed`                | `CanViewReportHrConfirmed`               | hr         | Branch, Department, Date range \*  | Confirmed Employees: Confirmation Date · Hire Date · Status · Name · Employee # · Job Title · Department · Branch · Type                                                                                              |
| `/reports/hr/terminated`               | Terminated/Resigned           | `hr-terminated`               | `CanViewReportHrTerminated`              | hr         | Branch, Department, Date range \*  | Exits: Exit Date · Status · Reason · Hire Date · Name · Employee # · Job Title · Department · Branch · Type                                                                                                           |
| `/reports/hr/profile-sheet`            | Employee Profile Sheet        | `hr-profile-sheet`            | `CanViewReportHrProfileSheet`            | hr         | Employee \*                        | Personal: Field · Value / Employment: Field · Value / Contact: Field · Value / Statutory and payment: Field · Value                                                                                                   |
| `/reports/payroll/register-branch`     | Payroll Register (Branch)     | `payroll-register-branch`     | `CanViewReportPayrollRegisterBranch`     | payroll    | Payroll cycle \*, Branch           | Branch Totals: Branch · Employees · Base Pay · Gross Pay · Deductions · Net Pay / Employees: Branch · Employee · Employee # · Job Title · Gross Pay · Deductions · Net Pay                                            |
| `/reports/payroll/register-department` | Payroll Register (Department) | `payroll-register-department` | `CanViewReportPayrollRegisterDepartment` | payroll    | Payroll cycle \*, Branch           | Department Totals: Department · Employees · Base Pay · Gross Pay · Deductions · Net Pay / Employees: Department · Employee · Employee # · Job Title · Gross Pay · Deductions · Net Pay                                |
| `/reports/payroll/cycle-summary`       | Payroll Cycle Summary         | `payroll-cycle-summary`       | `CanViewReportPayrollCycleSummary`       | payroll    | Payroll cycle \*, Branch           | Earnings: Code · Item · Employees · Amount / Deductions: Code · Item · Employees · Amount / Employer Contributions: Code · Item · Employees · Amount                                                                  |
| `/reports/payroll/gross-to-net`        | Gross to Net                  | `payroll-gross-to-net`        | `CanViewReportPayrollGrossToNet`         | payroll    | Payroll cycle \*, Branch           | Gross to Net: Employee · Branch · Base Pay · Earnings · Gross Pay · Total Deductions · Net Pay                                                                                                                        |
| `/reports/payroll/payslip`             | Payslip                       | `payroll-payslip`             | `CanViewReportPayrollPayslip`            | payroll    | Payroll cycle _, Employee _        | Pay Details: Cycle · Period · Branch · Department · Job Title · Base Pay · Total Deductions · Issued / Earnings: Item · Amount / Deductions: Item · Amount                                                            |
| `/reports/payroll/comparison`          | Payroll Comparison            | `payroll-comparison`          | `CanViewReportPayrollComparison`         | payroll    | Payroll cycle \*, Branch           | Employees: Employee · Employee # · Branch · Previous Gross · Current Gross · Previous Net · Current Net · Net Change                                                                                                  |
| `/reports/payroll/bank-schedule`       | Bank Payment Schedule         | `payroll-bank-schedule`       | `CanViewReportPayrollBankSchedule`       | payroll    | Payroll cycle \*, Branch           | Payment Schedule: Employee · Employee # · Branch · Bank · Account Name · Account Number · Net Pay                                                                                                                     |
| `/reports/payroll/momo-schedule`       | Mobile Money Schedule         | `payroll-momo-schedule`       | `CanViewReportPayrollMomoSchedule`       | payroll    | Payroll cycle \*, Branch           | Payment Schedule: Employee · Employee # · Branch · Mobile Money Number · Net Pay                                                                                                                                      |
| `/reports/payroll/cash-schedule`       | Cash Payment Schedule         | `payroll-cash-schedule`       | `CanViewReportPayrollCashSchedule`       | payroll    | Payroll cycle \*, Branch           | Payment Schedule: Employee · Employee # · Branch · Phone · Net Pay                                                                                                                                                    |
| `/reports/parcels/bookings`            | Booking Register              | `parcels-bookings`            | `CanViewReportParcelsBookings`           | —          | Source branch, Date range \*       | Bookings: Booking · Booked · Branch · Booked By · Sender · Parcels · Destinations · Charges                                                                                                                           |
| `/reports/parcels/tracking`            | Parcel Tracking               | `parcels-tracking`            | `CanViewReportParcelsTracking`           | —          | Branch (either end), Date range \* | Parcel Milestones: Tracking # · Status · From · To · Booked · Confirmed · Consignment · Dispatched · Arrived · Received · Delivered                                                                                   |
| `/reports/parcels/in-transit-out`      | In-Transit Outgoing           | `parcels-in-transit-out`      | `CanViewReportParcelsInTransitOutgoing`  | —          | Source branch                      | In Transit: Tracking # · Booking · To · Consignment · Dispatched · Hours in Transit · Receiver · Charge                                                                                                               |
| `/reports/parcels/in-transit-in`       | In-Transit Incoming           | `parcels-in-transit-in`       | `CanViewReportParcelsInTransitIncoming`  | —          | Destination branch                 | In Transit: Tracking # · Booking · From · Consignment · Dispatched · Hours in Transit · Receiver · Charge                                                                                                             |
| `/reports/parcels/failed`              | Undelivered Parcels           | `parcels-failed`              | `CanViewReportParcelsFailed`             | —          | Destination branch, Date range \*  | Returned Deliveries: Tracking # · Status · To · Receiver · Receiver Phone · Address · Rider · Assigned · Returned                                                                                                     |
| `/reports/parcels/aging`               | Parcel Aging                  | `parcels-aging`               | `CanViewReportParcelsAging`              | —          | Destination branch                 | Aging by Branch: Branch · Waiting · 0-3 days · 4-7 days · 8-14 days · 15+ days / Waiting Parcels: Tracking # · Booking · Status · To · Received · Days Waiting · Receiver · Receiver Phone                            |
| `/reports/parcels/uncollected`         | Uncollected Parcels           | `parcels-uncollected`         | `CanViewReportParcelsUncollected`        | —          | Destination branch                 | Uncollected Parcels: Tracking # · Booking · Status · From · To · Received · Days Waiting · Receiver · Receiver Phone · Charge                                                                                         |
| `/reports/consignments/manifest`       | Consignment Manifest          | `consignments-manifest`       | `CanViewReportConsignmentsManifest`      | —          | Branch (either end), Date range \* | Manifest: Consignment · Date · Status · From · To · Tracking # · Receiver · Parcel Status · Loaded · Arrived · Charge                                                                                                 |
| `/reports/consignments/dispatch`       | Branch Dispatch Manifest      | `consignments-dispatch`       | `CanViewReportConsignmentsDispatch`      | —          | Source branch, Date range \*       | Dispatched Consignments: Consignment · Status · To · Dispatched · Parcels · Arrived · Charges · Closed With Exceptions                                                                                                |
| `/reports/consignments/summary`        | Consignment Summary           | `consignments-summary`        | `CanViewReportConsignmentsSummary`       | —          | Branch (either end), Date range \* | Routes: Route · Consignments · Parcels · Arrived · Charges / Consignments: Consignment · Date · Status · From · To · Parcels · Arrived · Charges                                                                      |
| `/reports/transfers/internal`          | Internal Transfers            | `transfers-internal`          | `CanViewReportTransfersInternal`         | —          | Branch, Date range \*              | Transfers: Reference · Status · Branch · From · To · Parcels · Transferred By · Transferred · Acknowledged By · Acknowledged · Cancel Reason                                                                          |
| `/reports/inventory/products`          | Product Master List           | `inventory-products`          | `CanViewReportInventoryProducts`         | —          | Branch                             | Products: Product · SKU · Category · Unit · Minimum · On Hand · Locations · Recoverable                                                                                                                               |
| `/reports/inventory/stock-levels`      | Inventory Stock Levels        | `inventory-stock-levels`      | `CanViewReportInventoryStockLevels`      | —          | Branch                             | Stock Levels: Product · SKU · Category · Unit · Location · Branch · On Hand · Minimum · Updated                                                                                                                       |
| `/reports/inventory/by-location`       | Inventory by Location         | `inventory-by-location`       | `CanViewReportInventoryByLocation`       | —          | Branch                             | Locations: Location · Type · Products · Units on Hand · Below Minimum / Stock by Location: Product · SKU · Category · Unit · Location · Branch · On Hand · Minimum                                                    |
| `/reports/inventory/low-stock`         | Inventory Low Stock           | `inventory-low-stock`         | `CanViewReportInventoryLowStock`         | —          | Branch                             | Low Stock: Product · SKU · Category · Unit · Location · Branch · On Hand · Minimum · Shortfall                                                                                                                        |
| `/reports/inventory/movement`          | Inventory Stock Movement      | `inventory-movement`          | `CanViewReportInventoryMovement`         | —          | Branch, Date range \*              | Movements: Date · Type · Product · SKU · Category · Unit · Location · Branch · Quantity · Reference · By · Notes                                                                                                      |
| `/reports/inventory/adjustments`       | Inventory Stock Adjustments   | `inventory-adjustments`       | `CanViewReportInventoryAdjustments`      | —          | Branch, Date range \*              | By Reason: Reason · Adjustments · Net Change / Adjustments: Date · Reason · Product · SKU · Category · Unit · Location · Branch · Change · By · Notes                                                                 |
| `/reports/inventory/transfers`         | Inventory Stock Transfers     | `inventory-transfers`         | `CanViewReportInventoryTransfers`        | —          | Branch (either end), Date range \* | Transfers: Date · Status · Product · SKU · Category · Unit · From · To · Quantity · Fulfilled · Completed · By · Notes                                                                                                |
| `/reports/customers/master-list`       | Customer Master List          | `customers-master-list`       | `CanViewReportCustomersMasterList`       | —          | —                                  | Customers: Customer · Phone · Type · Email · Credit · Credit Limit · Terms (days) · Created                                                                                                                           |
| `/reports/customers/inactive`          | Inactive Customers            | `customers-inactive`          | `CanViewReportCustomersInactive`         | —          | Date range \*                      | Inactive Customers: Customer · Phone · Type · Email · Last Parcel · Customer Since                                                                                                                                    |
| `/reports/customers/top`               | Top Customers                 | `customers-top`               | `CanViewReportCustomersTop`              | —          | Source branch, Date range \*       | Ranking: Rank · Customer · Phone · Type · Parcels · Destinations · Charges · Share · Last Parcel                                                                                                                      |
| `/reports/customers/transactions`      | Customer Transactions         | `customers-transactions`      | `CanViewReportCustomersTransactions`     | —          | Customer, Date range \*            | Ledger: Date · Customer · Phone · Type · Source · Parcel · Amount · By · Notes                                                                                                                                        |
| `/reports/customers/payments`          | Customer Payments             | `customers-payments`          | `CanViewReportCustomersPayments`         | —          | Customer, Branch, Date range \*    | Payments: Received · Receipt # · Customer · Phone · Paid As · Parcel · For · Method · Amount · Branch · Cashier                                                                                                       |
| `/reports/cashier/open-shifts`         | Open Shifts                   | `cashier-open-shifts`         | `CanViewReportCashierOpenShifts`         | —          | Branch                             | Open Shifts: Cashier · Branch · Shift · Started · Hours Open · Opening · Collected                                                                                                                                    |
| `/reports/cashier/closed-shifts`       | Closed Shifts                 | `cashier-closed-shifts`       | `CanViewReportCashierClosedShifts`       | —          | Branch, Date range \*              | Closed Shifts: Cashier · Branch · Shift · Started · Ended · Opening · Cash Collected · All Collected · Closing                                                                                                        |
| `/reports/cashier/summary`             | Cashier Summary               | `cashier-summary`             | `CanViewReportCashierSummary`            | —          | Branch, Date range \*              | By Cashier: Cashier · Payments · Amount · Share / Cashier and Method: Cashier · Branch · Method · For · Payments · Amount · Tax                                                                                       |
| `/reports/cashier/payment-mix`         | Payment Method Mix            | `cashier-payment-mix`         | `CanViewReportCashierPaymentMix`         | —          | Branch, Date range \*              | By Method: Method · Payments · Amount · Share / By Charge: Charge · Payments · Amount · Share / Branch and Method: Branch · Method · Payments · Amount                                                                |
| `/reports/cash/variance`               | Cash Variance                 | `cash-variance`               | `CanViewReportCashVariance`              | accounting | Branch, Date range \*              | By Method: Method · Expected · Counted · Difference / Confirmations: Date · Branch · Location · Cashier · Cash Difference · MTN Difference · Telecel Difference · AirtelTigo Difference · Shortage · Overage · Status |
| `/reports/cash/shortage`               | Cash Shortage                 | `cash-shortage`               | `CanViewReportCashShortage`              | accounting | Branch, Date range \*              | By Cashier: Cashier · Days · Shortage / Shortage Days: Date · Branch · Location · Cashier · Accountant · Expected · Counted · Shortage · Status · Notes                                                               |
| `/reports/cash/overage`                | Cash Overage                  | `cash-overage`                | `CanViewReportCashOverage`               | accounting | Branch, Date range \*              | By Cashier: Cashier · Days · Overage / Overage Days: Date · Branch · Location · Cashier · Accountant · Expected · Counted · Overage · Status · Notes                                                                  |
| `/reports/attendance/absence`          | Absence                       | `attendance-absence`          | `CanViewReportAttendanceAbsence`         | hr         | Employee, Branch, Date range \*    | By Employee: Employee · Days / Absences: Date · Employee · Employee # · Department · Branch · Notes                                                                                                                   |
| `/reports/attendance/late`             | Late Arrivals                 | `attendance-late`             | `CanViewReportAttendanceLate`            | hr         | Employee, Branch, Date range \*    | By Employee: Employee · Days / Late Arrivals: Date · Employee · Employee # · Department · Branch · Check In · Check Out · Worked · Notes                                                                              |
| `/reports/attendance/monthly`          | Monthly Attendance            | `attendance-monthly`          | `CanViewReportAttendanceMonthly`         | hr         | Employee, Branch, Date range \*    | Monthly Attendance: Month · Employee · Employee # · Branch · Present · Late · Half Day · Absent · Leave · Off · Worked                                                                                                |
| `/reports/attendance/worked-hours`     | Worked Hours                  | `attendance-worked-hours`     | `CanViewReportAttendanceWorkedHours`     | hr         | Employee, Branch, Date range \*    | Worked Hours: Employee · Employee # · Branch · Worked Days · Worked · Average per Day · Records                                                                                                                       |
| `/reports/leave/by-employee`           | Leave by Employee             | `leave-by-employee`           | `CanViewReportLeaveByEmployee`           | hr         | Employee, Branch, Date range \*    | Leave by Employee: Employee · Employee # · Branch · Leave Type · Paid · Requests · Days Requested · Approved · Pending · Rejected                                                                                     |
| `/reports/leave/status`                | Leave Approval Status         | `leave-status`                | `CanViewReportLeaveStatus`               | hr         | Employee, Branch, Date range \*    | By Status: Final · Manager · Requests · Days / Requests: Employee · Employee # · Leave Type · From · To · Days · Manager · Final Status · Requested · Waiting (days) · Rejection Reason                               |
| `/reports/expenses/requests`           | Expense Requests              | `expenses-requests`           | `CanViewReportExpensesRequests`          | accounting | Branch, Date range \*              | By Status: Status · Requests · Amount / By Category: Category · Requests · Amount / Requests: Created · Reference · Branch · Category · Purpose · Funding · Amount · Status · Requested By · Rejection Reason         |
| `/reports/expenses/approved`           | Approved Expenses             | `expenses-approved`           | `CanViewReportExpensesApproved`          | accounting | Branch, Date range \*              | By Category: Category · Requests · Amount / Approved Requests: Created · Reference · Branch · Category · Purpose · Funding · Amount · Status · Requested By · Approved By                                             |
| `/reports/expenses/paid`               | Paid Expenses                 | `expenses-paid`               | `CanViewReportExpensesPaid`              | accounting | Branch, Date range \*              | By Category: Category · Requests · Amount / Paid Expenses: Created · Reference · Branch · Category · Purpose · Funding · Amount · Status · Requested By · Paid · Paid By · Posted                                     |
| `/reports/expenses/unpaid`             | Unpaid Expenses               | `expenses-unpaid`             | `CanViewReportExpensesUnpaid`            | accounting | Branch, Date range \*              | By Category: Category · Requests · Amount / Awaiting Payment: Created · Reference · Branch · Category · Purpose · Funding · Amount · Status · Requested By · Approved By                                              |
| `/reports/branch/revenue`              | Branch Revenue                | `branch-revenue`              | `CanViewReportBranchRevenue`             | accounting | Branch, Date range \*              | By Branch: Branch · Income / By Branch and Account: Branch · Account Code · Account · Journal Lines · Income                                                                                                          |
| `/reports/branch/expense`              | Branch Expense                | `branch-expense`              | `CanViewReportBranchExpense`             | accounting | Branch, Date range \*              | By Branch: Branch · Expense / By Branch and Account: Branch · Account Code · Account · Journal Lines · Expense                                                                                                        |
| `/reports/branch/payroll-cost`         | Payroll Cost by Branch        | `branch-payroll-cost`         | `CanViewReportBranchPayrollCost`         | payroll    | Payroll cycle \*, Branch           | Payroll Cost: Branch · Employees · Gross Pay · Employer Contributions · Payroll Cost · Deductions · Net Pay                                                                                                           |

### Data sources and rules

- **HR:** `employees` with department, job title, branch and manager. New hires, confirmations and
  terminations are dated on hire, confirmation and termination date; terminations list only
  resigned or terminated employees.
- **Attendance:** `attendance_records` (status, check-in/out, `minutes_worked`). Absence and Late
  list records with that status; Monthly and Worked Hours total days per status and worked minutes
  per employee (per month for Monthly).
- **Leave:** `leave_requests` overlapping the range. By Employee totals requested, approved, pending
  and rejected days per leave type; Approval Status lists both approval steps and how many days
  pending requests have waited.
- **Payroll:** `payroll_runs`, `payroll_run_employees`, `payroll_run_items` of the cycle's latest
  run; Comparison uses the previous period of the same payroll group.
- **Parcels and consignments:** `parcels`, `consignments`, `consignment_items`, `deliveries`,
  `parcel_internal_transfers`. Aging and Uncollected use the received time of parcels still
  waiting; Uncollected is 7 days or more.
- **Inventory:** stock levels, movements, adjustments and transfers; Low Stock is quantity below the
  product's minimum stock level (the inventory module's rule).
- **Customers:** customers, the credit transaction ledger, and payments (not voided) matched to the
  sender or receiver who paid.
- **Cashier:** `cashier_sessions_enhanced`; collected amounts are the payments of the shift's
  parcels. **Cash:** `daily_cash_confirmations` (expected, counted, shortage, overage).
- **Expenses:** `expense_requests`. Approved = approved, paid or posted; Paid = paid or posted, dated
  by payment; Unpaid = approved and not yet paid.
- **Branch revenue and expense:** income and expense journal lines per branch and account, signed
  as in Branch Profit Summary, so the two reports agree with it. **Payroll cost:** gross pay plus
  employer contributions per branch (employee's branch at run time) for a cycle.

## QA

1. Open each route in the table with its permission: the page shows the report on `ReportPage`
   with the listed parameters. Without the permission the route is refused; with the permission
   but the company module off (HR, payroll, accounting reports) the endpoint returns 403.
2. Payroll reports, payslip and employee profile: without the required parameter the table shows
   the "Select …" message and no request is sent.
3. Load a dated report without a range, or with `to` before `from`, or over 366 days: the server
   returns 400 and the page shows the error panel with Retry.
4. As a branch (non-head-office) user, change the branch parameter: results stay on the user's own
   branch.
5. Compare one report per area with the source screen for the same filters (for example Branch
   Revenue and Branch Expense against Branch Profit Summary; Cash Variance against Daily Cash
   Confirmations; Payroll Register by Branch against the payroll run).
6. A range with more than 5,000 matching rows shows "Rows shown: First 5,000".
7. Export CSV and Print work as for the other Reports Center reports.
8. `/reports/attendance/checkin-checkout` lands on `/reports/attendance/daily`;
   `/reports/cashier/variance` opens Cashier Variance. Close a session with a known opening balance
   and cash payments, count less than expected, and check the row shows a negative variance equal to
   the difference, and that Daily Cash shows the same expected balance and variance.

Automated tests: `report-catalog/scope.test.ts` (branch lock, date range, required parameters),
`routes.test.ts` (401, 403, branch lock, 400 before any query), `registry.test.ts` (server and client
reports match one to one, each page route is gated by the endpoint's permission, every query
builds), and `reports-center/catalog/catalog.test.ts` (parameters, every report builds from empty
and sparse rows, column groups name real columns). Every query was also run against a development
database in a read-only transaction.
