# API: Reporting

All paths are relative to `/v1`.

## Operational Report Endpoints

- `GET /reports/daily-cashier-sales`
- `GET /reports/daily-parcel-audit`
- `GET /reports/parcel-analytics`
- `GET /reports/parcel-analytics/details`
- `GET /reports/personal-analytics` (`from`, `to`; the signed-in user's own work; needs `CanViewPersonalAnalytics`; see [API](../API.md))
- `GET /reports/daily-cashier-sales/cashiers`
- `GET /reports/accounting/storage-waivers`
- `GET /reports/daily-cash-confirmations`
- `GET /reports/expense-by-category`
- `GET /reports/payroll-journal-reconciliation`
- `GET /reports/delivery-performance`
- `GET /reports/employees`
- `GET /reports/attendance`
- `GET /reports/leave-requests`
- `GET /reports/payroll-register`
- `GET /reports/payroll-overtime`
- `GET /reports/payroll-adjustments`
- `GET /reports/cashier-performance`
- `GET /reports/shift-revenue`
- `GET /reports/branch-profitability`
- `GET /reports/credit-exposure`
- `GET /reports/customer-credit-aging-detail`
- `GET /reports/tobepaid-outstanding` (needs `CanViewReportCashToBePaidOutstanding`)
- `GET /reports/tobepaid-collections-reconciliation` (needs `CanViewReportCashToBePaidCollectionsReconciliation`; before 2026-12-10 the server checked these two permissions the other way round)
- `GET /reports/parcel-status-summary`
- `GET /reports/sticker-print-usage`

Accounting financial-statement endpoints remain under `/accounting/reports/*`.

## Rules

- Reports use their underlying domain or dedicated report permission, not a single universal grant.
- Company-module gating still applies to HR, payroll, accounting, and other module-backed reports.
- Head-office and branch-scoped results are resolved on the server.
- Daily Parcel Audit requires `date=YYYY-MM-DD` and optionally `branchId` for head-office users.
  The server ignores a branch filter from branch staff and restricts them to their own branch.
  Missing company or branch context, invalid date, and missing permission reject the request.
  The response contains `filters`, `generatedAt`, and parcel `rows` with charge, sender/receiver
  principal payments, recognized delivery credit, receiver outstanding, payment status, and
  delivery/actor details. Empty cohorts return an empty `rows` array.
- Export and print are presentations of the returned report; they do not grant broader data access.
- Sticker Print Usage reads successful events recorded by `/shipments/parcels/sticker-prints`.
- Daily Cashier Sales cashier options must not infer a cashier assignment from an ordinary account role.
- A Daily Cashier Sales request with cashier type `FULL` includes payment records from Sender,
  Receiver, and Delivery cashier modules. The client may narrow the returned report after loading;
  this presentation filter does not alter the endpoint's company, branch, location, or cashier
  authorization scope.
- Daily Cashier Sales payment transactions include `sourceBranchId`, `sourceBranchName`,
  `destinationBranchId`, and `destinationBranchName` from their parcels. The client groups only
  returned, non-voided payments by branch-ID pair for the Sales by Route display and printout;
  sender, receiver, and delivery subtotals depend on cashier type and payer. A missing branch name
  falls back to its ID. Outstanding To Be Paid rows are excluded, and an empty result has no route
  rows. Existing permission and cashier/branch restrictions apply before any route aggregation.

See [Reporting Module](../REPORTING_MODULE.md) and the [Report Route Permission Matrix](../permissions/ROUTE_PERMISSION_REPORTS.md).

## Parcel analytics

Both parcel analytics endpoints require `CanViewReportParcelsStatusSummary`. Required
query fields are inclusive UTC booking dates `from`, `to`, and `basis=source|destination`.
Optional fields are `branchId`, `sourceId`, `destinationId`, and numeric current `status`
(0–20). Head office may select all company branches; other users are locked to their
authenticated branch under the chosen basis, including on drill-down requests.
Ranges must contain 1–366 valid calendar days. Missing authentication, permission, or
company/branch context rejects. Details accepts integer `page` (1–10000), returning
at most 50 rows with `hasMore`. Summary returns aggregate `totals`, `statuses`,
`branches`, `branchOptions`, zero-filled `trend`, `aging`, `previousParcels`,
`volumeGrowthPct`, applied `filters`, and `generatedAt`. An empty cohort returns zero
metrics, zero status/day buckets, and no branch rows.

Status and receiver balances are current even for historical booking periods. Monetary
fields are pesewas. See [Parcel Analytics](../PARCEL_ANALYTICS.md) for exact calculations,
response fields, aging exclusions, failure cases, and test scenarios.
