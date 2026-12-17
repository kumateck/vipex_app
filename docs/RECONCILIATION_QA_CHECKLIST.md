# Reconciliation QA Checklist

## Preconditions

1. Enable `reconciliation` in company modules.
2. Ensure user role has:
   - `CanReadReconciliation`
   - `CanCreateReconciliationSessions`
   - `CanApproveReconciliationSessions`
   - `CanCreateReconciliationBankSettlements`
   - `CanApproveReconciliationBankSettlements`
3. Ensure at least one branch exists.

## Route Separation

1. Open `/reconciliation/sessions` and confirm session list renders.
2. Open `/reconciliation/sessions/new` and confirm create form renders.
3. Open `/reconciliation/sessions/approvals` and confirm approvals page renders.
4. Open `/reconciliation/bank-settlements` and confirm settlement list renders.
5. Open `/reconciliation/bank-settlements/new` and confirm settlement create form renders.
6. Open `/reconciliation/bank-settlements/approvals` and confirm settlement approvals page renders.

## Session Reconciliation

1. Create a new session reconciliation entry.
2. Confirm it appears in session list with `Draft` status.
3. In approvals, click `Approve` and confirm status becomes `Confirmed`.
4. In approvals, click `Finalize` and confirm status becomes `Posted`.

## Bank Settlements

1. Create a new settlement record with expected and banked amounts.
2. Confirm variance is visible in list.
3. In settlement approvals, click `Approve` and confirm status updates.
4. Create another settlement and reject with reason; confirm rejection is saved.

## Pages on the ERP layout (2026-11-13)

1. Sessions and Bank settlements: combine search with the status and branch filters, then Reset. Paging appears after 20 rows. Stop the backend and see the error with Retry.
2. Session approvals:
   - **Approve** on a Draft session shows the confirmation with counted and expected cash; Cancel does nothing.
   - **Finalize** on a Confirmed session confirms first, then posts. Check the posting in accounting.
3. Bank settlement approvals: **Approve** confirms first. **Reject** with an empty reason shows "required"; with a reason, the settlement shows as Rejected with that reason.
4. Create session: save empty and see the branch and date errors. Enter -1 for expected cash and see the error. A blank counted cash saves as 0, as before.
5. Create bank settlement: amounts are in pesewas (500000 = GH₵ 5,000.00). With a blank settlement number, the server generates one.
6. Leave either create form mid-entry and see "Leave without saving?".
7. Sessions, bank settlements and both approval lists: the Amounts cell shows each figure with its label; the variance is the same figure the server returns (unchanged from before).

## Module Gate

1. Disable `reconciliation` in company modules.
2. Confirm `/reconciliation/*` pages are blocked in private layout.
3. Confirm reconciliation links are hidden in sidebar.
4. Confirm `/v1/reconciliation/*` endpoints return module-disabled error.

## Parcel reconciliation case undo

See [Undoing an executed case](PARCEL_OPERATIONS.md#undoing-an-executed-case).

1. Grant `CanReverseParcelReconciliation` to a test role. Execute a Void and Refund case on an
   arrived parcel that has a payment and a consignment. Choose **Undo**, enter a reason, leave
   payments unticked: the case shows **Undone**, the parcel is active at Arrived at Destination
   and back on its consignment, and the payment stays voided.
2. Repeat with **Restore the voided payments** ticked: the payment is active again and the
   cashier session totals include it.
3. Try **Undo** again on the same case (via the API): 400, nothing changes.
4. Without the permission, the button is hidden and the API returns 403.
5. Legacy case (executed before 2026-12-17): the dialog asks for **Status to restore**;
   Undo stays disabled until a status and reason are given.
6. Amount correction: Undo restores the original amounts; after a payment is taken on the
   parcel, Undo is refused with 409.
7. Parcel history shows **Reconciliation case undone** with the reason and who did it.

Automated: `tests/utils/parcel-reconciliation-undo-rules.spec.ts` (always runs) and
`tests/server/parcel-reconciliation-undo.spec.ts`, which needs an empty local database:
`RECONCILIATION_UNDO_TEST=1 TEST_DATABASE_URL=postgresql://…/vipex_reconciliation_undo_test bun test tests/server/parcel-reconciliation-undo.spec.ts`.

## Parcel reconciliation booking-code search

This is the separate **Parcels → Reconciliation Cases** workflow, using the shared parcel search.

1. After deploying/restarting the backend, open Create Reconciliation Case and search a known
   booking code as an officer in its source branch, then its destination branch. Verify the
   expected booking/tracking codes and amounts; repeat the search for a linked duplicate.
2. Verify a missing booking produces an empty result, and company/branch filters remain applied.
3. Confirm there is no generic "Something went wrong" response or PostgreSQL `53100` log under
   concurrent searches. New app connections must report `max_parallel_workers_per_gather=0`.
   Driver startup options must use the string `'0'`; numeric `0` is discarded by Postgres.js.
   The diagnostic's `--serial` output must explicitly report `parallel_workers: "0"`.
4. Use the read-only diagnostic described in [Parcel search performance](PARCEL_OPERATIONS.md#parcel-search-performance)
   to compare a failing production code with serial execution. No schema/data repair is required
   for the shared-memory failure reproduced on 2026-10-19.
5. Repeat with the affected booking typed in lowercase and uppercase, preserving the company,
   source-branch and pagination filters from the failed request. Verify one matching parcel and
   consistent totals. A source-code check alone does not verify runtime connection settings;
   run `postgres-session-settings.integration.spec.ts` against a local test database as described
   in the module document. Deploy/restart the backend before rechecking the production HTTP API.
6. This lookup is the **Find Transaction** field in **Create Reconciliation Case** (also used
   for a linked booking). It requests source-branch and destination-branch matches, merges
   duplicate parcel IDs, and uses the shared parcel list endpoint. If either request fails,
   correlate the response's request ID with the server's `api-server-error` record. A lone
   `discord-alert-failed` 404 is an alert transport failure and does not identify the SQL error.
   See [production API failure diagnostics](OBSERVABILITY_DISCORD_LOKI.md#production-api-failure-diagnostics).
