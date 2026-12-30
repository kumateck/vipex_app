# API: Reporting

All paths are relative to `/v1`.

## Operational Report Endpoints

- `GET /reports/daily-cashier-sales`
- `GET /reports/daily-parcel-audit`
- `GET /reports/customer-performance`
- `GET /reports/customer-performance/branches`
- `GET /reports/inactive-customers`
- `GET /reports/inactive-customers/branches`
- `GET /reports/customer-overdue`
- `GET /reports/parcel-analytics`
- `GET /reports/parcel-analytics/details`
- `GET /reports/personal-analytics` (`from`, `to`; the signed-in user's own work; needs `CanViewPersonalAnalytics`; see [API](../API.md))
- `GET /reports/daily-cashier-sales/cashiers`
- `GET /reports/daily-cashier-sales/options`
- `GET /reports/accounting/storage-waivers`
- `GET /reports/daily-cash-confirmations`
- `GET /reports/expense-by-category`
- `GET /reports/payroll-journal-reconciliation`
- `GET /reports/delivery-performance`
- `GET /reports/delivery-performance/options`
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

## In-transit reports

GET `/reports/in-transit-in` requires `CanViewReportParcelsInTransitIncoming`.
GET `/reports/in-transit-out` requires `CanViewReportParcelsInTransitOutgoing`.
Append `/options` for company branches and eligible destination pickup locations under the same grant.

Send `to` and optional `from` as inclusive YYYY-MM-DD dates. Omitting `from` forces
monthly grouping and `waitingOnly=true` through the cutoff. Bounded queries default to
all dispatched. Use `monthly=true` only for full years. Optional `branchId` means
destination for incoming and origin for outgoing, overridden by the active branch outside
head office. `otherBranchId` filters the opposite end and `locationId` filters pickup.

Results contain kind, generatedAt, pageSize, periods and items. Dispatch periods include
dispatched, received, inTransit, overdue and charges in pesewas for the filtered selection.
Omit page for statistics or send a 1-based integer up to 100000 for 1,000 oldest-first
details per page. Invalid parameters return 422, invalid ranges or partial monthly years
return 400, and missing permissions return 403. See [counting rules](../REPORTING_MODULE.md#in-transit-incoming-and-outgoing).

## Shift sales and branch stock

| GET path                | Permission                     | Specific filters                              |
| ----------------------- | ------------------------------ | --------------------------------------------- |
| `/reports/shift-sales`  | `CanViewReportCashierShifts`   | Optional `cashierId`                          |
| `/reports/branch-stock` | `CanViewReportParcelsRegister` | Optional `officeId` and boolean `waitingOnly` |

Append `/options` to either path for company and branch-scoped branches, locations,
departments, cashier choices and receiving offices. Unused choice arrays are empty.
Each options route uses the same grant as the data route.

Supply inclusive `from` and `to` dates in YYYY-MM-DD, optional `branchId`, `locationId`,
`departmentId`, and `monthly=true` for a full calendar year. Stock alone allows omitting
`from`, forcing currently waiting parcels through `to` and grouping by receipt month.
For the dedicated [Branch Stock by Status Report](../REPORTING_MODULE.md#branch-stock-by-status-report),
pass `byStatus=true`. Omit `status` for all statuses or send one integer from 0 to 20.
Providing a status also enables this mode. Invalid values return 422. In this mode,
omitting `from` retains the requested `waitingOnly` selection (default false).
The response adds `statuses`, an array of current status and count pairs across all
matching pages. The status filter applies to periods, totals and detail. An incompatible
pickup and status selection yields no matching detail or status totals.

Stock periods include both received and waiting counts. The waiting filter restricts
the detail register and displayed figures. Head office can choose branches. Other users
are restricted to their active branch. Cashiers without accounting access are restricted
to their own shifts even if they send a different ID.

Results include `kind`, `generatedAt`, `periods` and `pageSize`. Omit `page` for statistics.
A positive integer `page` up to 100000 returns the corresponding 1,000-row batch of
`items` or of each of `shifts` and `confirmations`. Totals are independent of the batch.
Sales amounts are in pesewas. `accountsEnabled` requires `CanReadAccounting` and the
Accounting module. Otherwise `confirmationCount` is zero, `confirmations` is empty and
`confirmed` and `unassigned` are null. See [calculation rules](../REPORTING_MODULE.md#shift-sales).

Missing authentication returns 401. Missing grants or required company or branch context
return 403. Malformed parameters fail validation. Reversed ranges, ranges over 366 days and
partial calendar years with monthly grouping return 400.

## Delivery Performance

Both GET routes require `CanViewReportParcelsDeliveryPerformance` and the authenticated
company. Head office may select a destination in that company. Other users are scoped to
their current branch even when another ID is supplied. Missing authentication returns 401.
Missing permission or required company or branch context returns 403.

- `/reports/delivery-performance/options` returns `branches` with `id` and `name`, plus
  `riders` and `deliveryCashiers` with `id`, `name` and `branchId`. Only active riders
  and active cashiers assigned to Delivery at non-deleted branches are offered.
- `/reports/delivery-performance` requires inclusive creation dates `from` and `to`
  in YYYY-MM-DD format. Optional `branchId`, `riderUserId` and `deliveryCashierUserId`
  intersect. Omit an ID to include all within scope. Invalid ID formats fail validation.
  A reversed range returns 400. Unmatched combinations return 200 with empty rows.
  Rows include nullable `deliveryCashierUserId` and `deliveryCashierName`. See
  [delivery outcomes and attribution](../REPORTING_MODULE.md#delivery-performance).

## Audit trail reports

| Endpoint                        | Report permission              | Event scope                                               |
| ------------------------------- | ------------------------------ | --------------------------------------------------------- |
| `GET /reports/audit/user`       | `CanViewReportAuditUser`       | Company events, optionally filtered by actor              |
| `GET /reports/audit/module`     | `CanViewReportAuditModule`     | Company events, optionally filtered by entity type        |
| `GET /reports/audit/entity`     | `CanViewReportAuditEntity`     | Company events, optionally filtered by entity type and ID |
| `GET /reports/audit/suspicious` | `CanViewReportAuditSuspicious` | Action or message contains an audit signal keyword        |
| `GET /reports/audit/deleted`    | `CanViewReportAuditDeleted`    | Parcel events with action `PARCEL_SOFT_DELETED`           |
| `GET /reports/audit/roles`      | `CanViewReportAuditRoles`      | Events with entity type `role`                            |

Every endpoint also requires `CanListAuditLogs`. The server derives company scope from
the staff session. Web, desktop, and mobile API clients use the same contract.

- Optional `page` and `pageSize` are positive integers. Defaults are 1 and 20.
  Maximum page size is 100. Rows are sorted by event time, then log ID, both descending.
- Optional `from` and `to` are inclusive ISO 8601 timestamps with an explicit UTC
  offset. For example, use `from=2026-10-22T00:00:00Z`.
- Optional `actorUserId`, `entityType`, `entityId`, and `action` are exact filters.
  Deleted Parcels fixes both `entityType` and `action`. User Role Permissions fixes
  `entityType`. The server enforces those fixed values regardless of the query.
- Optional `search` matches action, entity type, or message case-insensitively.
  Suspicious Changes also accepts `signal=override|reject|failed|delete|suspicious`.
  With `signal` omitted, any of these keywords qualifies. Search and signal filters
  combine, and the signal keyword must occur in the action or message.

A successful response contains `{ data, meta }`. Each event contains `id`, `companyId`,
`actorUserId`, `actorUserName`, `entityType`, `entityId`, `entityLabel`, `action`, `message`,
`metadata`, and `createdAt` in UTC. Actor details, entity ID, message, and metadata can be
null. The audit reports and `GET /v1/audit/logs` resolve actor names and record labels
within the company. Unsupported or missing records have a null `entityLabel`.
Pagination metadata includes `totalRecords`, `totalPages`, `page`, `pageSize`,
`hasNextPage`, and `hasPreviousPage`. Empty or out-of-range pages return an empty array.
Invalid filters or reversed timestamps return 400. Missing authentication returns 401. Missing permissions or company context return 403. Requests return 503 if audit
storage cannot initialize.

QA scenarios cover authentication, report-specific permissions, company isolation,
inclusive date bounds, consistent pagination, deleted and role classification, and
combining search with a suspicious signal. Run the PostgreSQL suite with
`AUDIT_REPORTS_TEST=1` and `TEST_DATABASE_URL` pointing to an empty local
`vipex_audit_reports_test` database.

## External audit evidence

These authenticated GET endpoints share the `/reports/audit/evidence` prefix.

| Path                  | Filters in addition to the common period         | JSON totals                                                                                                         |
| --------------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| `/trial-balance`      |                                                  | Opening, period, and closing debit and credit totals with differences                                               |
| `/journal-lines`      | `accountId`, `entryId`, `sourceType`, `sourceId` | Line count, debits, credits                                                                                         |
| `/cash-confirmations` | `exceptionsOnly=true`                            | Record and exception counts, expected and counted amounts across all four channels, recorded shortages and overages |
| `/bank-settlements`   | `exceptionsOnly=true`                            | Record and exception counts, expected and banked amounts, recorded variance                                         |
| `/parcel-payments`    | `parcelId`, `status=received\|credit\|voided`    | Record count, received gross/net/tax, credit gross, voided gross                                                    |

`from` and `to` are required inclusive Ghana dates in `YYYY-MM-DD` form.
The maximum period is 366 days. Head office can specify a company `branchId`
or omit it to read all company branches. Other staff are limited to their
authenticated branch. No query parameter can change the authenticated company.

JSON responses contain `period` with the effective branch ID, `generatedAt` in UTC,
`currency` set to `GHS`, `data`, and `totals`. Amounts ending in `Psw` are integer
pesewas. Register totals cover all matching rows under the supplied filters.
Registers also include `meta` and accept `page` and `pageSize`. They default to
page 1 with 20 rows and support up to 100 rows per page. Rows sort by record date
and ID. Journal lines add entry ID as a tie-breaker before line ID. Trial balance
rows sort by account code and ID. Empty queries return empty arrays and zero totals.

For both financial and operational evidence, JSON retains original IDs and enum values.
Registers add nullable names such as `bookedByName` and `sourceBranchName`, resolved
in the same company and read snapshot. Journal lines add `sourceReference`, cash
confirmations add `journalLinked`, and discrepancies include available manifest and parcel
codes. CSV consumers should use name and business reference columns. CSV omits ID columns,
uses readable category labels and leaves unresolved names empty. Amounts remain in pesewas.

Use `format=csv` for a download of all matching detail rows, up to 5,000. CSV
requests omit pagination. The report's totals are available in JSON. Invalid
parameters or periods return 400. Missing authentication returns 401. Missing
permissions, module access, company context, or branch access return 403. A head-office
branch selection outside its company returns 404. A CSV selection over the limit
returns 422. Responses use `Cache-Control: private, no-store` when successful.

See [External audit evidence](../AUDIT_EVIDENCE.md) for source rules, permissions,
and limitations of the live data.

## Operational audit reports

These authenticated GET endpoints share the `/reports/audit/operations` prefix.

| Path                     | Period selects | Optional filters                       | JSON totals                                                                        |
| ------------------------ | -------------- | -------------------------------------- | ---------------------------------------------------------------------------------- |
| `/parcel-lifecycle`      | Booking date   | `parcelId`, `exceptionsOnly=true`      | Parcels, received, delivered, returned, in transit, cancelled, deleted, exceptions |
| `/consignment-receiving` | Manifest date  | `consignmentId`, `exceptionsOnly=true` | Rows, distinct manifests, expected, arrived and missing items, exception rows      |
| `/internal-transfers`    | Transfer date  | `transferId`, `pendingOnly=true`       | Rows, distinct transfers, parcel items, distinct pending transfers                 |
| `/discrepancies`         | Report date    | `consignmentId`, `openOnly=true`       | Discrepancies, open, resolved, without a linked parcel                             |
| `/reconciliation-cases`  | Request date   | `parcelId`, `openOnly=true`            | Cases, open, executed, rejected, voided payments                                   |

All five use the [common evidence period, pagination, CSV and error rules](#external-audit-evidence).
For example, `GET /reports/audit/operations/consignment-receiving?from=2026-10-01&to=2026-10-31&exceptionsOnly=true`
returns filtered manifest rows and control totals. Only reconciliation cases include
`currency`, as their source rows contain amounts in pesewas. JSON totals count the
full filtered set. Rows sort by the period date and record ID, with parcel ID as
a tie-breaker for manifest and transfer items. Recorded timestamps and current
outcomes can extend past the selected period. See [Operational evidence rules](../AUDIT_EVIDENCE.md#operational-audit-reports).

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
- `/reports/daily-cashier-sales/options` returns active `branches` (`id`, `name`) and `locations`
  (`id`, `name`, `branchId`) in the caller's company and branch scope. It accepts
  `CanViewReportCashierShifts` or `CanReadAccounting`; other callers get 403. Cashiers without
  accounting access get empty lists, as they do from `/cashiers`, and the report returns only
  their own sales. An ordinary staff account is never treated as a cashier.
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

## Top Customers

`GET /reports/customer-performance` requires `from` and `to` as inclusive Ghana payment dates
(`YYYY-MM-DD`, 1–366 days). Optional `role` accepts `all` (the default), `sender`, or `receiver`.
Optional `branchId` selects a payment branch for head office. Branch staff are locked to their
authenticated branch even if they supply a different ID. Both endpoints require
`CanViewReportCustomersTop`. `GET /reports/customer-performance/branches` returns branch options
as `{ id, name }` records within the same authorization scope.

The report returns applied `filters` (including `branchName`), `generatedAt`, ranked `rows`,
a `summary`, and `kpis`. Each row contains `customerId`, `customerName`, nullable `telephone`, distinct
`paidParcels`, and `senderPaidPsw`, `receiverPaidPsw`, and `totalPaidPsw` in integer pesewas.
The summary returns the same amount fields and `payingCustomers`. KPIs contain
`averagePerCustomerPsw`, `senderSharePct`, `receiverSharePct`, `repeatCustomers`,
`repeatCustomerRatePct`, `topTenSharePct`, `previousTotalPaidPsw`, `collectionGrowthPct`,
and comparison dates `previousFrom` and `previousTo`. Percentages are in percentage points
and ratios with zero denominators return `null`. A valid empty result returns
an empty row array and zero summary values. Missing authentication, permission, or company or
branch context rejects the request. Invalid filters and head-office branch IDs outside the
company also reject. See [Top Customers](../REPORTING_MODULE.md#top-customers) for payment attribution.

## Inactive Customers

`GET /reports/inactive-customers` accepts `days=30|60|90|180` (default `90`) and optional
`branchId`. Branch scope and override behavior follow Top Customers. The response contains
`generatedAt`, `branchName`, the applied `inactiveDays`, the rolling threshold `inactiveSince`,
and `rows`. Each row contains customer identity, nullable telephone, `lastPaymentAt`, and
`daysSincePayment` in whole days. Customers with no eligible payments or a payment at or
after the threshold are excluded. This endpoint and `GET /reports/inactive-customers/branches`
require `CanViewReportCustomersInactive`.

## Customer Overdue Balances

`GET /reports/customer-overdue` accepts optional `band=all|1-30|31-60|61-90|91+` (default `all`)
and optional `customerSearch` (name or telephone substring, up to 100 characters). The request
requires `CanViewReportCustomersAging` and authenticated company context. The response contains
applied `filters`, `asOfDate` in Ghana, `generatedAt`, `summary`, and `rows`. Rows include customer
identity, nullable telephone, `oldestDueDate` within the selected band, and the same amount
fields as the summary (`overduePsw`, `bucket1To30Psw`, `bucket31To60Psw`, `bucket61To90Psw`,
and `bucket91PlusPsw`). An empty result returns zero amounts and no rows. Invalid filter values
are rejected. See [Customer Insights](../REPORTING_MODULE.md#customer-insights) for calculations.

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
