# External audit evidence

The external audit evidence APIs give authorized reviewers period balances, the
posted journal lines behind them, parcel receipt records, daily cash confirmation
records, and recorded bank settlements. Use the source references and downloadable
registers to select samples and trace them back to the operational records.

## Operational audit reports

The APIs under `/v1/reports/audit/operations` trace the parcel and its custody
through booking, manifest receiving, internal movement, final delivery, and
exception handling. Use booking, tracking, manifest, transfer, discrepancy, and
case identifiers to follow a sample across reports.

| Report                      | Source and controls                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Parcel lifecycle            | One row per booking-date parcel. Includes booking, receiving and confirmation timestamps, current status, current holder, and the latest active delivery record with a delivery timestamp for currently delivered parcels. Deleted parcels remain visible and are counted separately. The exception filter includes deleted, returned, cancelled, discrepancy, and aged-in-warehouse parcels.                                                         |
| Consignment receiving       | One row per active manifest item, with the item-level recorded arrival and operator, manifest closure, and exception sign-off. A manifest without active items has a row with a blank parcel ID. Removed items are excluded. The exception filter includes active items without a recorded arrival and rows on manifests closed with exceptions, including an empty flagged manifest. An unreceived item on an open manifest may still be in transit. |
| Internal transfers          | One row per transfer item, with origin and destination holders, initiating operator, and acknowledgement or cancellation details. An empty transfer is represented by one row. The pending filter selects transfers awaiting acknowledgement. Distinct transfer counts avoid counting a multi-parcel transfer more than once.                                                                                                                         |
| Parcel discrepancies        | One row per discrepancy with the recorded branch, classification, reported identifiers, reporter, and resolution attribution. Records for physical parcels without system matches remain visible. The open filter selects unresolved discrepancies.                                                                                                                                                                                                   |
| Parcel reconciliation cases | One row per correction case with original and proposed charges, status, requester, approval, execution, cashier session reference, and number of voided payments. The open filter includes both requested and approved cases awaiting execution.                                                                                                                                                                                                      |

The reports use current status and recorded outcomes. The period selects the booking,
manifest, transfer, discrepancy report, or case request date respectively. Receiving,
handover, approval, and execution timestamps can fall after the selected period.
This supports following a period's records through to their current outcome.

`CanViewAuditParcelOperations` covers lifecycle, receiving, and transfers.
`CanViewAuditParcelExceptions` covers discrepancies and parcel reconciliation cases.
Head office can read across its company or select one branch. A branch-scoped user can
see parcels, manifests, and cases that cite the branch as source or destination.
Transfers and discrepancies use their recorded branch. Discrepancies without a branch
are available in company-wide scope. The APIs provide identifiers and recorded
attribution. They omit customer names, contact details, addresses, signatures, and
evidence links. See [Operational audit API contract](api/REPORTING.md#operational-audit-reports).

## Evidence and control totals

| Report             | Source and controls                                                                                                                                                                                                                                                                                                                                                            |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Trial balance      | Uses posted journal batches. Shows opening net balances split into debit or credit, gross debit and credit activity during the period, closing net balances, and debit-minus-credit differences. An account with only opening activity still appears.                                                                                                                          |
| Journal lines      | Shows posted journal lines with branch and location names, account, amounts, source type, available business reference and approval and posting attribution. JSON retains entry, batch and source IDs. The unfiltered period debit and credit totals tie to the trial balance for the same scope.                                                                              |
| Cash confirmations | Shows expected and counted amounts for cash, MTN, Telecel, and Airtel with recorded shortages and overages, cashier and accountant names, workflow status, and journal link status. An exception is a difference in any channel, a recorded shortage or overage, an unposted confirmation, or a missing journal entry reference. Offsetting channel differences still qualify. |
| Bank settlements   | Shows recorded expected and banked amounts, variance, settlement and bank references, and who submitted, approved, or rejected the record. An exception is an unapproved settlement, a variance or amount mismatch, or a blank bank reference.                                                                                                                                 |
| Parcel payments    | Shows receipt and booking references, payer, method, payment component, cashier, stored gross/net/tax amounts, and void details. Non-voided receipts, non-voided credit, and voided payments total separately. Payments remain in the source register if their parcel was deleted.                                                                                             |

The trial balance and journal use journal entry date. Cash confirmations use confirmation
date, bank settlements use settlement date, and parcel payments use receipt date. Each
date range includes both requested Ghana calendar days. Journal lines use their own
branch and location when set and the journal entry values otherwise.

These reports read live records. Backdated postings and later voids can change an
earlier period's report. A receipt recorded in the period and voided later appears as
voided with its void timestamp. JSON totals and the accompanying register page use
one database snapshot per request. Each later page or download runs a new query.
Bank settlements reflect records entered in Vipex. Bank statements and third-party
confirmations remain separate sources. The parcel register is an operational receipt
population, while the journal is the posted ledger. A journal source ID can be traced
where recorded. Posting and receipt workflows can differ in timing and scope.

## Access and exports

Each evidence area has its own read permission. The ledger and cash confirmation
reports require accounting enablement. The bank settlement report requires the
reconciliation module. Head-office accounts can request all branches of their
company or select one. Other accounts are limited to their authenticated branch.
Assign the required evidence permissions to a staff account with the intended
company and branch scope. Evidence permissions grant access to the matching exports.

Web, desktop, mobile, and integrations use the same HTTP contract with an
authenticated staff session.

### Web page

Web and desktop open all ten reports at `/reports/audit/evidence` (menu: Audit & Compliance
Reports > External Audit Evidence). Any one evidence permission shows the menu entry and opens
the page; the Report list only offers the reports the user holds the permission for. Without
any, the page explains which permission to ask for. The native mobile app has no screen.

- Choose the report, the period (default: the 1st of this month to today), the branch (head
  office only; others see their own branch) and the report's filter (Exceptions only, Open only
  or Pending only), then **Load report**. Nothing loads until then.
- Totals cover the filtered period. The shared data table groups related values, such as
  booking and tracking codes, the two branches on a route, and each operator with the time
  of their action. Amounts display in cedis, flags as Yes/No and timestamps in local time.
  A group without data shows a dash. Scroll within the table to reach more rows or columns.
- The server resolves current staff, branch, location and warehouse names within the company.
  A missing directory record leaves the name blank. The table, printout and CSV omit database
  keys. Use booking, manifest, receipt, settlement and other business references for tracing.
- Registers page on the server (25, 50 or 100 rows). The trial balance loads every account.
- **Export CSV** downloads the server CSV for the whole filtered period (no paging, up to 5,000
  rows; above that the API error is shown). The file gets a byte order mark and is named
  `audit-<report>-<from>-to-<to>.csv`.
- **Print** includes the loaded register page or all trial balance accounts. Landscape A4
  output has one company letterhead, the period, branch, filter, row range, generation details
  and compact period totals. Column headings repeat across sheets. Printing uses the full
  set of grouped columns even if some are hidden on screen.
- Failure cases: a missing permission or disabled module returns the API error with Retry;
  an empty period shows "No records for this period and filter".

The reports are also available through the API. JSON provides
totals and pagination for the operational and financial registers. CSV provides filtered rows
up to 5,000 records. The trial balance provides all account rows in JSON and supports
CSV. JSON retains source identifiers and selected operational fields, including
recorded memos or reasons where specified. They omit customer contact details and
bank account credentials. See [API contract](api/REPORTING.md#external-audit-evidence).

## QA scenarios

- Load a parcel with different booking and receiving staff. Verify both names, both branch
  names and readable status on screen, in print and in CSV. Include a missing staff record
  and a foreign-company reference. Neither should expose a key or a foreign name.
- On a narrow screen, scroll down and across, change the page size and advance one page.
  Verify the headings remain visible and pagination is reachable. Print a 50-row page and
  check for rows on sheet one, repeated headings, the correct row range and period totals.

- Compare the trial balance to the journal's gross debit and credit totals for the
  same branch and dates. Check prior activity, a late posting, an unposted batch, a
  next-day entry, and a cross-company account reference.
- Create cash differences that cancel across channels. Confirm the exception filter
  still includes the confirmation. Check unposted and missing-journal records.
- Check recorded bank settlements with balanced amounts, a missing reference, an
  amount variance, and an unapproved status. Compare totals with the selected subset.
- Check a normal receipt, credit, a later void, and a deleted parcel. Verify each
  amount is assigned to the correct total and a foreign parcel join exposes no booking.
- Exercise each evidence permission, enabled and disabled modules, company and
  branch isolation, invalid dates, empty results, and CSV samples. Verify that CSV
  escapes formula-like text and rejects a selection greater than 5,000 records.

On the web page, check: a user with only `CanViewAuditCashEvidence` sees only Cash
confirmations; a user with none sees no menu entry; Exceptions only sends
`exceptionsOnly=true`; Export CSV on a page-2 view still exports the whole period; a branch
user has no Branch picker. Unit tests: `src/features/reporting/audit-evidence/utils/audit-evidence.test.ts`.

Run `tests/server/audit-evidence.spec.ts` with `AUDIT_EVIDENCE_TEST=1` and
`TEST_DATABASE_URL` pointing to an empty local `vipex_audit_evidence_test` database.

For operational QA, trace a parcel whose delivery was reversed and check that
its stale delivery record is excluded. Reconcile arrived and missing active
manifest items, including a removed item and an empty manifest. Verify a transfer
with several parcels counts once, a physical discrepancy without a parcel is
visible, and an approved correction remains open until execution. Exercise scope
and grant failures, Ghana day boundaries, pagination totals, and CSV download.
Run `tests/server/audit-operations.spec.ts` with `AUDIT_OPERATIONS_TEST=1` and
`TEST_DATABASE_URL` pointing to an empty local `vipex_audit_operations_test` database.
