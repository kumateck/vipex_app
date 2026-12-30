# Route Permissions: Reports

Generated from `src/shared/permissions/constants.ts` (`RoutePermissionOverrides`) on 2026-11-13.

Financial, operational, people, customer, parcel, inventory, and audit report route overrides.

| Route                                     | Permission key                                                    |
| ----------------------------------------- | ----------------------------------------------------------------- |
| `/reports`                                | `CanReadReportsHub`                                               |
| `/reports/financial/trial-balance`        | `CanViewReportFinancialTrialBalance`                              |
| `/reports/financial/account-statement`    | `CanViewReportFinancialAccountStatement`                          |
| `/reports/financial/income-statement`     | `CanViewReportFinancialIncomeStatement`                           |
| `/reports/financial/profit-loss`          | `CanViewReportFinancialProfitLoss`                                |
| `/reports/financial/balance-sheet`        | `CanViewReportFinancialBalanceSheet`                              |
| `/reports/financial/cash-flow`            | `CanViewReportFinancialCashFlow`                                  |
| `/reports/financial/general-ledger`       | `CanViewReportFinancialGeneralLedger`                             |
| `/reports/financial/journal-listing`      | `CanViewReportFinancialJournalListing`                            |
| `/reports/financial/account-activity`     | `CanViewReportFinancialAccountActivity`                           |
| `/reports/branch/monthly-summary`         | `CanViewReportBranchMonthlySummary`                               |
| `/reports/branch/revenue`                 | `CanViewReportBranchRevenue`                                      |
| `/reports/branch/expense`                 | `CanViewReportBranchExpense`                                      |
| `/reports/branch/profit-summary`          | `CanViewReportBranchProfitSummary`                                |
| `/reports/branch/payroll-cost`            | `CanViewReportBranchPayrollCost`                                  |
| `/reports/payroll/payslip`                | `CanViewReportPayrollPayslip`                                     |
| `/reports/payroll/cycle-summary`          | `CanViewReportPayrollCycleSummary`                                |
| `/reports/payroll/gross-to-net`           | `CanViewReportPayrollGrossToNet`                                  |
| `/reports/payroll/register-employee`      | `CanViewReportPayrollRegisterEmployee`                            |
| `/reports/payroll/register-branch`        | `CanViewReportPayrollRegisterBranch`                              |
| `/reports/payroll/register-department`    | `CanViewReportPayrollRegisterDepartment`                          |
| `/reports/payroll/earnings`               | `CanViewReportPayrollEarnings`                                    |
| `/reports/payroll/deductions`             | `CanViewReportPayrollDeductions`                                  |
| `/reports/payroll/overtime`               | `CanViewReportPayrollOvertime`                                    |
| `/reports/payroll/comparison`             | `CanViewReportPayrollComparison`                                  |
| `/reports/payroll/bank-schedule`          | `CanViewReportPayrollBankSchedule`                                |
| `/reports/payroll/momo-schedule`          | `CanViewReportPayrollMomoSchedule`                                |
| `/reports/payroll/cash-schedule`          | `CanViewReportPayrollCashSchedule`                                |
| `/reports/payroll/journal-posting`        | `CanViewReportPayrollJournalPosting`                              |
| `/reports/hr/master-list`                 | `CanViewReportHrMasterList`                                       |
| `/reports/hr/profile-sheet`               | `CanViewReportHrProfileSheet`                                     |
| `/reports/hr/contact-list`                | `CanViewReportHrContactList`                                      |
| `/reports/hr/by-department`               | `CanViewReportHrByDepartment`                                     |
| `/reports/hr/by-job-title`                | `CanViewReportHrByJobTitle`                                       |
| `/reports/hr/by-status`                   | `CanViewReportHrByStatus`                                         |
| `/reports/hr/new-hires`                   | `CanViewReportHrNewHires`                                         |
| `/reports/hr/confirmed`                   | `CanViewReportHrConfirmed`                                        |
| `/reports/hr/terminated`                  | `CanViewReportHrTerminated`                                       |
| `/reports/hr/hierarchy`                   | `CanViewReportHrHierarchy`                                        |
| `/reports/attendance/daily`               | `CanViewReportAttendanceDaily`                                    |
| `/reports/attendance/monthly`             | `CanViewReportAttendanceMonthly`                                  |
| `/reports/attendance/late`                | `CanViewReportAttendanceLate`                                     |
| `/reports/attendance/absence`             | `CanViewReportAttendanceAbsence`                                  |
| `/reports/attendance/worked-hours`        | `CanViewReportAttendanceWorkedHours`                              |
| `/reports/attendance/checkin-checkout`    | `CanViewReportAttendanceCheckinCheckout`                          |
| `/reports/leave/requests`                 | `CanViewReportLeaveRequests`                                      |
| `/reports/leave/status`                   | `CanViewReportLeaveStatus`                                        |
| `/reports/leave/by-employee`              | `CanViewReportLeaveByEmployee`                                    |
| `/reports/leave/calendar`                 | `CanViewReportLeaveCalendar`                                      |
| `/reports/expenses/requests`              | `CanViewReportExpensesRequests`                                   |
| `/reports/expenses/approved`              | `CanViewReportExpensesApproved`                                   |
| `/reports/expenses/paid`                  | `CanViewReportExpensesPaid`                                       |
| `/reports/expenses/unpaid`                | `CanViewReportExpensesUnpaid`                                     |
| `/reports/expenses/by-category`           | `CanViewReportExpensesByCategory`                                 |
| `/reports/cash/daily-confirmation`        | `CanViewReportCashDailyConfirmation`                              |
| `/reports/cash/variance`                  | `CanViewReportCashVariance`                                       |
| `/reports/cash/overage`                   | `CanViewReportCashOverage`                                        |
| `/reports/cash/shortage`                  | `CanViewReportCashShortage`                                       |
| `/reports/customers/master-list`          | `CanViewReportCustomersMasterList`                                |
| `/reports/customers/statement`            | `CanViewReportCustomersStatement`                                 |
| `/reports/customers/transactions`         | `CanViewReportCustomersTransactions`                              |
| `/reports/customers/payments`             | `CanViewReportCustomersPayments`                                  |
| `/reports/customers/credit-summary`       | `CanViewReportCustomersCreditSummary`                             |
| `/reports/customers/aging`                | `CanViewReportCustomersAging`                                     |
| `/reports/customers/overdue`              | `CanViewReportCustomersAging`                                     |
| `/reports/customers/top`                  | `CanViewReportCustomersTop`                                       |
| `/reports/customers/inactive`             | `CanViewReportCustomersInactive`                                  |
| `/reports/parcels/bookings`               | `CanViewReportParcelsBookings`                                    |
| `/reports/parcels/register`               | `CanViewReportParcelsRegister`                                    |
| `/reports/parcels/daily-audit`            | `CanViewReportParcelsDailyAudit`                                  |
| `/reports/parcels/tracking`               | `CanViewReportParcelsTracking`                                    |
| `/reports/statistics/in-transit-out`      | `CanViewReportParcelsInTransitOutgoing`                           |
| `/reports/parcels/in-transit-out`         | `CanViewReportParcelsInTransitOutgoing`                           |
| `/reports/statistics/in-transit-in`       | `CanViewReportParcelsInTransitIncoming`                           |
| `/reports/parcels/branch-stock-by-status` | `CanViewReportParcelsRegister`                                    |
| `/reports/parcels/in-transit-in`          | `CanViewReportParcelsInTransitIncoming`                           |
| `/reports/parcels/delivered`              | `CanViewReportParcelsDelivered`                                   |
| `/reports/parcels/failed`                 | `CanViewReportParcelsFailed`                                      |
| `/reports/parcels/home-delivery-fees`     | `CanViewReportParcelsHomeDeliveryFees`                            |
| `/reports/parcels/aging`                  | `CanViewReportParcelsAging`                                       |
| `/reports/parcels/uncollected`            | `CanViewReportParcelsUncollected`                                 |
| `/reports/consignments/manifest`          | `CanViewReportConsignmentsManifest`                               |
| `/reports/consignments/summary`           | `CanViewReportConsignmentsSummary`                                |
| `/reports/consignments/dispatch`          | `CanViewReportConsignmentsDispatch`                               |
| `/reports/consignments/receiving`         | `CanViewReportConsignmentsReceiving`                              |
| `/reports/transfers/internal`             | `CanViewReportTransfersInternal`                                  |
| `/reports/transfers/pending`              | `CanViewReportTransfersPending`                                   |
| `/reports/transfers/acknowledged`         | `CanViewReportTransfersAcknowledged`                              |
| `/reports/cashier/shifts`                 | `CanViewReportCashierShifts`                                      |
| `/reports/cashier/open-shifts`            | `CanViewReportCashierOpenShifts`                                  |
| `/reports/cashier/closed-shifts`          | `CanViewReportCashierClosedShifts`                                |
| `/reports/cashier/revenue`                | `CanViewReportCashierRevenue`                                     |
| `/reports/cashier/summary`                | `CanViewReportCashierSummary`                                     |
| `/reports/cashier/variance`               | `CanViewReportCashierVariance`                                    |
| `/reports/cashier/payment-mix`            | `CanViewReportCashierPaymentMix`                                  |
| `/reports/inventory/stock-levels`         | `CanViewReportInventoryStockLevels`                               |
| `/reports/inventory/low-stock`            | `CanViewReportInventoryLowStock`                                  |
| `/reports/inventory/movement`             | `CanViewReportInventoryMovement`                                  |
| `/reports/inventory/adjustments`          | `CanViewReportInventoryAdjustments`                               |
| `/reports/inventory/transfers`            | `CanViewReportInventoryTransfers`                                 |
| `/reports/inventory/by-location`          | `CanViewReportInventoryByLocation`                                |
| `/reports/inventory/products`             | `CanViewReportInventoryProducts`                                  |
| `/reports/audit/evidence`                 | any `CanViewAudit*Evidence` or `CanViewAuditParcel*` (one of six) |
| `/reports/audit/user`                     | `CanViewReportAuditUser`                                          |
| `/reports/audit/module`                   | `CanViewReportAuditModule`                                        |
| `/reports/audit/entity`                   | `CanViewReportAuditEntity`                                        |
| `/reports/audit/suspicious`               | `CanViewReportAuditSuspicious`                                    |
| `/reports/audit/deleted`                  | `CanViewReportAuditDeleted`                                       |
| `/reports/audit/roles`                    | `CanViewReportAuditRoles`                                         |

## Audit trail report APIs

Each `GET /v1/reports/audit/{user,module,entity,suspicious,deleted,roles}` route
requires `CanListAuditLogs` and the matching report permission in the table.
Results are scoped to the authenticated company across its branches. Requests
without an authenticated company context return 403.

## External audit evidence APIs

| API under `/v1/reports/audit/evidence`     | Required permission           | Company module |
| ------------------------------------------ | ----------------------------- | -------------- |
| `GET /trial-balance`, `GET /journal-lines` | `CanViewAuditLedgerEvidence`  | Accounting     |
| `GET /cash-confirmations`                  | `CanViewAuditCashEvidence`    | Accounting     |
| `GET /bank-settlements`                    | `CanViewAuditBankEvidence`    | Reconciliation |
| `GET /parcel-payments`                     | `CanViewAuditPaymentEvidence` |                |

The grants apply to JSON and CSV. Head-office users can read across their company
or choose a company branch. Other users are limited to their authenticated branch.
See [External audit evidence](../AUDIT_EVIDENCE.md).

## Operational audit APIs

| API under `/v1/reports/audit/operations`                                         | Required permission            |
| -------------------------------------------------------------------------------- | ------------------------------ |
| `GET /parcel-lifecycle`, `GET /consignment-receiving`, `GET /internal-transfers` | `CanViewAuditParcelOperations` |
| `GET /discrepancies`, `GET /reconciliation-cases`                                | `CanViewAuditParcelExceptions` |

The same grants govern JSON and CSV. Head-office users can read across their
company or choose one company branch. Other users are restricted to their
authenticated branch. The APIs read parcel operations without an accounting
or financial reconciliation module dependency. See [Operational audit reports](../AUDIT_EVIDENCE.md#operational-audit-reports).

## Customer Insights APIs

`/reports/customers/top`, `GET /v1/reports/customer-performance`, and
`GET /v1/reports/customer-performance/branches` require `CanViewReportCustomersTop`.
Head office can report across its company or select one of its company branches.
Other users are locked to their authenticated payment branch. Both APIs derive company
and branch access from the session and require an authenticated company context.

`GET /v1/reports/inactive-customers` and `GET /v1/reports/inactive-customers/branches` require
`CanViewReportCustomersInactive` and use the same payment branch scope as Top Customers.
`GET /v1/reports/customer-overdue` requires `CanViewReportCustomersAging` and reads the
authenticated company's credit ledger across branches. None of these reports adds a
module gate or a new permission grant.

## Parcel analytics

`/reports/parcels/analytics` resolves through the shared `/reports/parcels/` read rule
to `CanViewReportParcelsStatusSummary`. This is a prefix-resolved route, not a new
exact override. Both `GET /v1/reports/parcel-analytics` and its `/details` endpoint
require the same permission and authenticated company scope. Head office may select
company branches; other users are forced to their own branch for the chosen source/
destination basis. Missing company/branch context fails closed. No BI module gate
or new permission is added. See [Parcel Analytics](../PARCEL_ANALYTICS.md).

## Personal analytics

`GET /v1/reports/personal-analytics` requires `CanViewPersonalAnalytics` (the legacy
`view_personal_analytics` alias that the `/analytics` module menu also accepts is not enough
for the endpoint). It is self-only: the server takes the user and company from the session
and accepts no user or company parameter, so no permission lets one user read another's
figures. The `/analytics` page shows the Personal module's figures only when the user holds
the current key.
