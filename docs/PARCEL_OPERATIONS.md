# Parcel Operations

## Scope

Parcel operations cover booking, parcel creation, payment responsibility, physical movement, custody transfer, receiving, pickup, delivery, and exception handling.

### Long Parcel Text Across Workflows

On web and desktop, all application tables wrap long text within columns bounded to 24rem.
This shared display policy follows parcel details/content through booking, consignments, transit,
receiving, call outcomes, shelf assignment, pickup, cashier, delivery, search, and reports, including
plain HTML tables. Existing narrower location columns are retained. Nested single-line and clipped
text also wraps, including words without spaces; rows grow to display the complete value. Calendar
day grids and printed document layouts keep their existing sizing. Empty-value placeholders,
stored data, permissions, and processing rules are unchanged.

Mobile parcel cards normally wrap descriptions. Super Search descriptions and Queue Management
detail values now also grow without a line limit.

QA checklist:

- Check a short description and the existing empty-value placeholders.
- Follow a parcel with a long contents list through the workflows above. Also check a long word
  without spaces: all text must remain visible without widening its column or overlapping others.
- Repeat in narrow and wide web/desktop windows, including plain tables and nested text previously
  truncated. Confirm selection, actions, numeric values, location wrapping, calendar day grids, and
  print previews still work. Repeat long descriptions in mobile search and queue details.

### Agent Who Charged the Parcel

Staff select **Agent who charged the parcel** for each parcel while entering its charge. Web,
desktop, and mobile booking forms require an explicit selection and start with no agent selected.
The same selector is required when an officer prices and completes a self-service draft. It records
the person responsible for the quoted parcel charge, which may differ from the logged-in creator,
the officer completing the draft, or the cashier collecting payment. It does not collect payment
or change the charge, payment responsibility, tax, printing, cashier session, or parcel status rules.

The server lists only active users in the authenticated company and source branch, returning
`{ id, fullname }`. Booking options require `CanCreateBookingWithParcels`; self-service options
require `CanCompleteSelfServiceBookings`. Neither requires `CanReadUsers`. Head-office and missing
branch/company contexts are rejected. Different parcels in the same booking may have different
agents. The booking transaction rechecks and locks selected user rows until commit, rejecting
unknown, inactive, wrong-company, wrong-branch, and empty-string IDs with a parcel-indexed error.
Rejected selections create no booking, parcel, or payment records; a self-service draft remains
uncompleted. A failed agent lookup offers Retry; no available agent prevents form completion.

Attribution is stored in nullable `parcels.charge_agent_user_id varchar(25)` referencing `users(id)`.
Booking audit metadata also records `chargeAgentUserIds` in parcel order. For compatibility with
installed mobile/desktop clients, API requests may omit `chargeAgentUserId` or send `null`; these
produce NULL attribution rather than guessing an agent. Existing historical parcels remain NULL.
The public customer self-service form does not choose a staff agent.

#### Production Rollout

Migration `0080_parcel_charge_agent` is additive and idempotent. It preserves existing rows, amounts,
statuses, and any existing attribution. It adds a nullable column without a default or backfill,
checks schema drift, and adds an absent FK as `NOT VALID` so existing rows are not scanned under
the ALTER lock. Equivalent FKs retain their name and validation state. Conflicting definitions
fail for manual review. Lock acquisition is limited to 3 seconds and each statement to 15 seconds;
failure rolls back. An aligned schema performs no ALTER.

1. Run read-only `bun run scripts/check-parcel-assignment-schema.ts` against the intended database
   and review every pending migration, including earlier entries.
2. Apply the vetted migrations with the existing migration runner before deploying the backend
   that reads/writes the new column. Retry at a quieter time if lock acquisition times out.
3. Deploy backend and updated clients. The previous clients continue to submit without attribution.
4. After commit, separately validate a newly added FK during an appropriate operational window:

```sql
BEGIN;
SET LOCAL lock_timeout = '3s';
SET LOCAL statement_timeout = '60s';
ALTER TABLE public.parcels
  VALIDATE CONSTRAINT parcels_charge_agent_user_id_users_id_fk;
COMMIT;
```

Only use this constraint name if `0080` created it. Validation scans existing rows, so it is a
separate step; review pre-existing orphan values if validation fails. Application rollback can
leave the additive column/FK in place without changing parcel data. This change does not run a
production migration automatically.

Historical read-only preflight on 2026-10-12 found the configured production database at migration
`0078`, with `0079_pickup_queue_legacy_uniqueness` and `0080_parcel_charge_agent` pending and the
legacy parcel-only queue index still present. This is not a current schema check: verify the target
server's migration ledger and indexes before deployment. If the legacy index remains, `0079` must
be applied before a parcel with an unserved ticket can receive a ticket on a later date. No
production writes were performed for that preflight.

QA covers multi-parcel selections, independent creator/cashier attribution, inactive/wrong-branch/
wrong-company rejection, unchanged payments and amounts, empty selection, failed lookup/retry,
form reset, and legacy NULL requests. Repeat ordinary creation and self-service pricing on web,
desktop, and mobile. Automated booking tests use `CHARGE_AGENT_BOOKING_TEST=1` with a dedicated
local `vipex_charge_agent_booking_test` database in `TEST_DATABASE_URL`. Migration tests use
`CHARGE_AGENT_MIGRATION_TEST_DATABASE_URL` pointing only to an empty local
`vipex_charge_agent_migration_test` database, covering normal migrator registration, preservation,
idempotency, schema drift, FK enforcement, and lock-timeout rollback.
The migration suite also reproduces production's pending `0079` + `0080` batch, checking preserved
parcel/ticket data and complete batch rollback when the new column cannot acquire its lock.

When a staff member enters a second receiver during a call outcome, office pickup, receiver
cashier handover, or rider handover, web and mobile resolve the exact telephone against active
customers in the authenticated company. A match in either the primary or secondary telephone
field links that existing customer to the parcel without creating or changing the customer record.
If no match exists, the server creates a new customer. The form still requires a name and valid
ten-digit telephone before submission. A missing customer-create permission or failed lookup or
creation leaves the parcel outcome/handover unsaved. This does not change ordinary customer
creation, which still rejects duplicate telephones. QA: enter a phone already saved as a primary
number and then as a secondary number, confirm each links the existing ID; enter a new number and
confirm one customer is created; verify a missing permission and invalid phone do not update the
parcel. Repeat the existing-number case on mobile call outcomes.

The web and desktop **Called** dialog also supports **Change Main Receiver** for a sender-requested
replacement. It shows the current main receiver and telephones. After staff enter a valid
ten-digit new telephone, an exact match in the company (primary or secondary telephone) displays
the existing customer's name and links that customer ID. If there is no match, staff enter a name
and the server creates a customer, then associates the new ID with `parcels.receiver_id`. This is
a single-parcel action. Saving also applies the selected
call outcome. It clears the former second-receiver and handover-card fields so an earlier handover
authorization cannot carry over to the new main receiver. SMS/email options remain available for
the single outcome and use the newly linked main receiver. The server requires the parcel to remain
assigned to the call agent, at their destination branch, and in an outcome-eligible state. A
missing or invalid telephone, missing name for a new customer, same existing main receiver, or
concurrent parcel change rejects the association. QA: lookup a number stored as primary and as
secondary, create a new receiver, save each outcome, check the updated receiver ID and notification
target, then verify wrong-branch, reassigned, stale, and duplicate-main-receiver requests fail.

Call-center assignment and shelf-picker updates are separate permission-gated workflows. Their pages
require `CanReadCallCenterAssignment` and `CanReadShelfPickerUpdate`; mutations require
`CanAssignCallCenterParcels` and `CanUpdateParcelShelfPicker`; adding, changing, or removing a
second receiver on either page requires `CanManageParcelSecondReceiver`. Shelf-picker assignment is stored on
the parcel in `parcels.shelf_picker_staff_id`, so it remains available when pickup queues are
disabled. When an active pickup queue exists, the server mirrors the assignment to
`pickup_queues.picker_staff_id` for compatibility. The server enforces these permissions
independently of sidebar visibility.

### Parcel Assignment and Call Outcome location scope

Parcel Assignment and Call Outcome use the signed-in user's company and destination branch.
When the user has an assigned location, parcel queues include only parcels whose pickup
location matches it, and assignment officer options include only active users at that same
branch and location. Parcels or officers without a location are excluded from a location-scoped
session. When the user has a branch but no location, all pickup locations in that branch are
available, including parcels and active officers with no location. Call Outcome continues to
show only parcels assigned to the signed-in call agent; the branch fallback does not expose
other agents' work. Search, pagination, payment filters, the **Uncontacted** and
**Contacted** tabs (web and desktop), and **Include saved outcomes** (mobile) retain this scope.
Missing company or branch context rejects queue access; officer options are empty.

The server applies this scope to `/shipments/parcels/call-center`, `/call-center/assigned`, and
general parcel searches with `assignedToCurrentUser=true`, overriding caller-supplied company,
destination branch, and location filters for those assigned searches. Assignment saves validate
both the parcel's pickup location and the target officer's active company/branch/location.
Call-attempt saves and main-receiver changes also
check the authenticated location. Out-of-scope parcels return 404; an unavailable or inactive
assignment officer returns 400. Bulk assignment validates the whole selection and commits it in
one transaction, so a mixed-location or otherwise invalid selection makes no partial assignments.
Duplicate IDs or selections outside 1–200 parcels are rejected.

These rules apply to web and Electron desktop pages and to mobile clients using the assigned
call-center queue and outcome endpoints. Existing assignments are not rewritten automatically;
a branch user without a location can review and correct a previous cross-location assignment.
No schema migration is required.

QA scenarios: sign in at HAK and verify Anloga Junction parcels and officers are excluded;
try single and mixed-location bulk assignments directly and verify no changes persist; repeat
call saves and main-receiver changes on an old misassigned parcel; verify same-location
saves succeed. Sign in with a branch and no location and verify every location in that branch
is available, other branches are excluded, and inactive officers remain unavailable. Repeat
search, pagination, and saved-outcome filtering. Automated coverage:
`call-center-scope.test.ts` and `tests/server/call-center-location-scope.routes.spec.ts`.

### Call-center assignment schema compatibility

The application stores call-center assignments in the nullable
`public.parcels.call_center_assigned_to_user_id varchar(25)` column referencing `public.users(id)`.
The field previously existed in TypeScript without a committed migration, so a database built
only from migrations could raise **column does not exist** when searching or creating parcels.
Migration `0078_parcel_call_center_assignment` repairs that omission. It preserves existing
assignments and equivalent foreign keys, including differently named constraints. It does not
change parcel rows, statuses, payment amounts, storage accruals or historical staff assignments.
When the column is absent, existing parcels receive NULL (unassigned); there is no staff backfill.

The repair checks column type/nullability and foreign-key compatibility before proceeding.
Unexpected definitions fail for manual review rather than replacing them. An aligned database
performs no ALTER TABLE. A missing column/FK requires a brief table lock; the migration has a
3-second lock timeout and 15-second statement timeout, and failure rolls back the transaction.
New foreign keys use `NOT VALID` to enforce new writes without scanning old parcel rows while
the ALTER lock is held. After migration commits, validate a newly created constraint separately:

```sql
BEGIN;
SET LOCAL lock_timeout = '3s';
SET LOCAL statement_timeout = '60s';
ALTER TABLE public.parcels
  VALIDATE CONSTRAINT parcels_call_center_assigned_to_user_id_users_id_fk;
COMMIT;
```

Run this validation only when that constraint was newly created. Existing equivalent validated
constraints retain their names and validation state. Validation failure can indicate pre-existing
orphan staff IDs; review those records instead of deleting assignments automatically. `NOT VALID`
does not defer checking new assignments. Validation scans existing rows, so schedule it separately
and retry after lock contention or a statement timeout.

Read-only preflight: `bun run scripts/check-parcel-assignment-schema.ts`. It uses `CHECK_DATABASE_URL`
or `.env`/environment `DATABASE_URL`, connects with read-only transactions, and reports database
identity/search path, parcel schemas, required column definitions, FK validation state and pending
migration tags. It does not apply migrations, create databases, or print credentials/customer data.
`CHECK_DATABASE_URL` can point to another environment without changing the application's settings.
The production check on 2026-10-08 found the column and its validated FK already present, with
migrations through `0077` applied. The configured local `vipex_test` database lacked this column;
it also had `0077` pending. Production was not modified during this check. An error still occurring
on another server requires checking that server's actual database/schema before applying a repair.

Migration QA (`tests/server/parcel-call-center-assignment-migration.spec.ts`) uses a dedicated
empty local `vipex_call_center_migration_test` database via `MIGRATION_TEST_DATABASE_URL`.
It covers missing-column repair, preserved parcel/payment data and assignments, repeated runs,
equivalent validated FK preservation, concurrent writes on an aligned schema, lock-timeout
rollback, incompatible types/conflicting FKs, and deferred validation of pre-existing orphans.
These shared database rules affect web, desktop, mobile and backend jobs; no new permission,
route or API payload is introduced.

### Shelf pickup reassignment

Pickup ticket history follows daily uniqueness: one active ticket per parcel and queue date,
and a branch-wide serial for tickets issued on the same Ghana calendar day. The historical database index continues to protect branch/location/date numbers. Ended tickets and tickets on different dates can
share a parcel. The legacy lifetime key `pickup_queues_parcel_uq` conflicts with this behavior
and causes duplicate-key failures in the reassignment history tests. Migration `0011` originally
removed it, but some databases retained it after their migration ledger advanced.

Forward repair `0079_pickup_queue_legacy_uniqueness` removes only that obsolete key. It first
checks that the legacy key has the expected parcel-only definition and that both replacement
daily unique indexes are valid, ready and have compatible columns/predicates. Missing or
incompatible replacements stop the migration without relaxing uniqueness. It preserves all
ticket rows and replacement index identities; it does not recreate indexes or change parcel,
payment or delivery data. Dependent foreign keys cause an error rather than being removed.
The repair uses a 3-second lock timeout and 15-second statement timeout, with atomic rollback.
An already aligned database makes no change and takes no queue table lock. Read-only preflight
`scripts/check-parcel-assignment-schema.ts` now includes pickup queue index definitions.

QA: `tests/server/pickup-queue-uniqueness-migration.spec.ts` covers history preservation,
repeated runs, both retained daily protections, missing/wrong replacement definitions,
lock-timeout rollback, and constraint-backed/standalone legacy indexes. Reassignment fixtures
use midnight UTC queue dates and increasing ticket numbers so they obey daily queue uniqueness.
Run `bun run migrate:test`, then `bun run test:prepush`; do not skip the hook or remove uniqueness
from tests to hide the failure. Production repair requires verifying that environment's current
indexes; applying this migration to the local test database does not update production.

Queue boards and **Waiting for Pickup** use the current Ghana calendar day (midnight UTC) on
web, desktop and Android. Search still finds parcels without a current ticket. Issue a fresh
ticket for a parcel that went unserved on a previous day. Both ticket rows remain in history,
and leaving the pickup workflow closes all open tickets for the parcel. Concurrent requests
for the same parcel return today's ticket; numbers are reserved in sequence for each branch,
location and date, including the branch's fallback queue with no location. General parcel lists
show one queue row per parcel. The dedicated reassignment screen still recognises a picker
stored on an older active ticket.

Office pickup and new receiver payment require today's ticket where the branch uses queues.
An already prepared receiver handover keeps its original ticket for signature and confirmation
across midnight. Staff open that parcel in **Receiver signatures**. QA: keep a ticket open from
yesterday, search for the parcel today and issue a new ticket twice. Verify both requests return
today's code, the parcel appears once, and successful handover closes the open tickets while
preserving their records. Repeat with a prepared receiver handover awaiting signature.

**Pickup & Collection → Reassign Shelf Pickup** opens the separate page at
`/parcels/shelf-pickup-reassignment`. It requires the existing
`CanUpdateParcelShelfPicker` permission; `CanReadShelfPickerUpdate` alone does not allow
reassignment. Shelf Picker Update now offers **Assign Shelf Picker** for unassigned parcels and
**Reassign Shelf Pickup** for assigned parcels. Reassignment opens the dedicated page. Assigned
pickers in Waiting for Pickup and Receiver Cashier have a permission-gated link to that page;
unsaved handover/payment forms are not submitted by following it.

The page lists assigned, undeleted parcels eligible for office pickup at the signed-in user's
company and destination branch, including both paid and to-be-paid parcels. Users can search
booking/tracking codes, names and telephones, and paginate the results. A legacy assignment from
the latest active pickup ticket is included when the parcel itself has no picker; ended tickets
alone do not make a parcel eligible. Only one row per parcel appears in this page's results,
even when older tickets exist. Selecting a parcel shows its current picker and an inline form for
choosing an active replacement. Staff must belong to the same company and branch and, when the
operator has a location, that location. An operator without a location can select active branch
staff. The currently assigned staff cannot be saved as a new reassignment. Staff/list load failures
show a retry action; typing a search does not fetch until Search is pressed.

Saving changes the parcel picker and all active pickup tickets in one transaction. Ended tickets,
queue numbers/codes, parcel status, payments and delivery confirmation are preserved. Each
successful change records the acting user, previous/new picker IDs, affected active ticket IDs,
and timestamp in parcel audit history. An audit failure rolls back the assignment. A duplicate
save of the current assignment makes no further change or audit event. The page sends the picker
shown when selecting the parcel as `expectedPickerStaffId`; if another user changes it first,
the server returns 409 and the user must select it again from refreshed results. Delivered,
confirmed, deleted or wrong-branch parcels cannot be reassigned.

This page is available in web and Electron desktop. Mobile has no dedicated reassignment screen;
the shared endpoint now enforces these server checks for every client. No new database migration
or permission key is required. Existing integrations can omit the optional expected picker for
compatibility, but still require company/branch/staff validation. QA is covered by
`shelf-pickup-reassignment.service.spec.ts` and `.routes.spec.ts`: parcel/ticket synchronization,
ended-ticket preservation, no-queue and legacy assignments, stale/concurrent updates, audit
rollback, inactive/wrong-location/wrong-branch staff, delivered/deleted parcels, read-only denial,
permission-only page/API access, and duplicate-free scoped search. Manual QA: open the sidebar
page and each handover link, submit searches, select a replacement, save, then verify the current
picker in Shelf Picker Update, Waiting for Pickup and Receiver Cashier.

Client route registration is verified by `tests/utils/client-page-routes.spec.ts` for this page
and all four storage clearance pages. Web development and builds regenerate the router
automatically; see [Client Applications](CLIENT_APPLICATIONS.md#web-application). A missing route
in an older bundle requires rebuilding and serving the updated web application.

The Call Center Assignment and Shelf Picker Update tables show a Payment column and legend: green
is **Paid**, amber is **To Be Paid**, blue is **Partial**, and indigo is **Credit**. A Paid
parcel shows its paid amount, a To Be Paid parcel shows its balance due, and a Partial parcel shows
both. Credit identifies principal held on the sender's account. The indicator is informational and
does not change assignment behavior.

Shelf Picker Update lists unassigned parcels first across the full paginated result. Its existing
date column shows **Created** from the parcel creation timestamp and **Received** from its recorded
receipt timestamp in the same cell; missing or invalid timestamps show `-`. This display does not
change assignment order. Assigned parcels follow.
Within each group, branches using pickup queues retain queue-number order when
there is no search; other results retain creation order. The server considers both the parcel's
stored shelf-picker assignment and a legacy pickup-queue assignment when determining whether a
parcel is assigned. A failed list request leaves the current table error visible and does not
change any assignment. QA: check Paid, To Be Paid, and Partial rows for the correct amount lines;
assign a picker to a parcel on page one, refresh, and verify that it moves below all unassigned
rows, including those on later pages; repeat on a branch with pickup queues enabled.
Verify both date lines for a newly received parcel and the `-` fallback for a legacy row without a
receipt timestamp.

Web and Electron **Shelf Picker Update** show a **Queue Number** column when the signed-in
branch uses pickup queues. It shows today's active ticket number, or `—` for search results
without an active ticket. Ended tickets do not supply a number or duplicate rows. The column
is hidden when queues are disabled. Mobile shows the queue number on **Awaiting Pickup**
results for active tickets only when the branch uses pickup queues. QA: compare a branch
with queues enabled and one with queues disabled, then search for parcels with an active ticket,
only an ended ticket, and no ticket.

Shelf Picker Update, the Pickup Queue Board and mobile queue screens refresh after live queue
changes. Bursts of changes produce one refresh, and at least two seconds separate scheduled reads.
On web and Electron Shelf Picker Update, an uncached search, page or page-size change can show a
skeleton. A background refresh keeps the current results and updates rows by parcel ID. Scheduled
reads wait while a parcel menu, assignment, edit, second-receiver form or parcel details is open.
The socket stays connected, so changes during the action result in one follow-up refresh when it
closes. A read already in progress can still finish. An assignment save explicitly refreshes the
current search and page. If another picker assigns the parcel first, the server still checks the
original assignment when staff save.

QA: on web and Electron, open a parcel action menu, start an assignment and choose a staff member.
From a second device, call and complete several tickets at the same branch. Verify the menu or
dialog stays open during the action, the staff selection stays set, and the table catches up after
the action closes without resetting the search or page. Repeat with disconnected live updates and
with a failed background read. Automated: `tests/utils/pickup-queue-refresh-scheduler.spec.ts`.

While a submitted search term is active, web and Electron Shelf Picker Update no longer refresh
live. A search drops the queued-only filter and reads every awaiting-pickup parcel in the branch,
so live queue changes and the 15-second fallback (used without a socket) are ignored rather than
held. Submitting a search, pressing **Search** again with the same term, paging, and the page's own
actions (assign picker, edit, second receiver, request home delivery) still reload the list.
Clearing the search and pressing **Search** reloads the queue list once and resumes live updates;
changes that happened during the search are not replayed as an extra read. Only the submitted term
counts; typing in the search field does not pause updates. The Pickup Queue Board's search
filters the loaded cards in the browser only (no request) and does not pause live updates. Waiting for Pickup, Receiver Cashier and Call Center Assignment do not use
pickup-queue live refresh. Mobile is unchanged: Awaiting Pickup (office pickup) and the handover
note queues still refresh on live queue changes while a search is active.
QA: open Shelf Picker Update with live updates connected, submit a search, then call and complete
tickets from a second device; verify no list request follows. Clear the search and verify one list
request, then further queue changes refresh the list again. Automated:
`tests/utils/live-pickup-queue-search.spec.tsx`.

On **Shelf Picker Update**, typing in the search field changes only the draft text; it no longer
fetches parcels or staff on each keystroke. Pressing **Search** commits the trimmed term and
loads the matching parcel list. Pagination keeps that submitted term, and pressing **Search**
again with the same term refreshes the list. The branch staff options load once per signed-in
session/branch change, not on every list refresh. A staff-option failure displays an error toast
without suppressing an otherwise successful parcel list. This affects web and Electron desktop;
mobile uses its own screens. QA: type a long query and verify zero requests until submit, then
one parcel-list request; paginate and verify the term persists without another staff-directory
request; submit the same term to refresh, and verify list and staff failures are independent.

Call Center Assignment shows sender and receiver names with every available telephone, payment
status and applicable balances, parcel details, creation and received date/time together in the
existing date column, and the current assignee. Invalid or missing timestamps show `-`.
Unassigned parcels appear before assigned parcels across the full paginated result. Within each
group, the newest effective received date is first; creation time is the fallback for legacy rows
without a received timestamp. Paid rows omit a zero To be paid line, To Be Paid rows omit a zero
Paid line, and Partial rows show both balances.
Waiting for Pickup (Awaiting Pickup parcels) and Receiver Cashier also show **Created** and
**Received** together in their existing date column. Each uses the parcel's `createdAt` and
`receivedAt` from the current list response; no new endpoint or sort order is introduced.
QA: compare Created on all four pages to the parcel record, confirm Received is unchanged, and
verify a missing receipt timestamp displays `-` without affecting sorting or actions.

### Grouped Customer, Route and Parcel columns (design system v2)

Parcel tables show related fields in one column as labelled lines instead of one column per field
(standard in `docs/DATATABLE.md`):

- **Customer:** Receiver, Telephone (both numbers), Receiving staff when set, 2nd receiver and
  Telephone (Pickup Queue and Call Center Assignment), Sender, Telephone. The CS badge stays on the
  Receiver line.
- **Route:** Source, Location, Destination, Location (pickup location → receiving office).
- **Parcel:** Details, Content.

Applies to Parcel Status, Call Center Assignment, Waiting for Pickup, Receiver Cashier, In Transit,
Processed Consignments, Receive Parcels, Pickup Queue, Sender Payments, Discrepancies, Uncollected
and Super Search; also Shelf Picker Update (Customer without sender, with 2nd receiver and Home
delivery), Home Delivery Address Collection, Dispatch and Rider Assigned, Rider Current and Rider
History (Customer without sender), Delivery Cashier (Customer without sender, with 2nd receiver),
Internal Transfers search (Customer with sender) and Internal Transfer History (**Route**: From, To).
On the home-delivery and internal-transfer tables the CS badge moved from the Booking column to the
Receiver line. Only the layout changes: the same response fields are read, and no request,
sort key or permission changes. In Transit's route labels changed from From/To to
Source/Destination. Empty values show `-`.

Waiting for Pickup searches when **Enter** or **Search** is pressed, as before v2; clearing the box
shows the list again at once. QA: type a booking code without pressing Enter and confirm no search
request is sent; press Enter and confirm one request.

#### Shared table and page layout: branch operation screens

These screens moved from the legacy table inside a card to the shared table (`ServerDataTable` /
`ClientDataTable`) and the list page layout (title, description and actions in the page header;
search and filters in the table toolbar; load errors shown in the table with **Retry**). Requests,
query arguments, polling, permissions, dialogs and printing are unchanged. Clients: web and desktop.

| Screen                                                                                                    | Columns (group: lines)                                                                                                                                                                                                        |
| --------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Branch Receiving Manifest (incoming consignments)                                                         | Consignment; **Dispatch**: From, Date; **Arrivals**: Arrived (x of y), Pending; Status; Action                                                                                                                                |
| Call Center Assignment                                                                                    | Booking; **Customer**; **Pickup** (office); Payment; **Dates**; **Parcel**; **Assignee**; Action                                                                                                                              |
| Pickup Queue                                                                                              | Booking; **Customer**; **Parcel**; **Route**; **Pickup**: Queue, Payment; Action                                                                                                                                              |
| Delivery Cashier, Finalization tab                                                                        | Booking (with pickup office, storage fee); **Customer** (no sender, with 2nd receiver); **Delivery**: Rider, Address, Delivered; **Amounts**: Delivery fee, To be paid; Action                                                |
| Delivery Cashier, Upcoming Handovers tab                                                                  | **Reference**: Booking, Tracking, Consignment; **Customer** (with 2nd receiver); **Parcel**; **Route**; **Delivery**: Stage, Rider, Address; **Payment** (paid / to be paid, Delivery fee, Fee to collect); **Dates**; Action |
| Parcel Discrepancies                                                                                      | Booking; **Discrepancy**: Type, Notes; **Customer**; **Route**; **Recorded**: At, By; Action                                                                                                                                  |
| In Transit (sending and receiving)                                                                        | Select (incoming); No.; Booking; **Parcel**; **Customer**; **Route**; **Consignment**: Number, Sent, Remaining; Action                                                                                                        |
| Home Delivery Address Collection                                                                          | Booking; **Customer**; **Parcel**; To Be Paid; Action                                                                                                                                                                         |
| Home Delivery Dispatch                                                                                    | Booking; **Customer**; **Parcel**; **Delivery**: Status, Address, Drop-off; **Amounts**: To be paid, Delivery fee; Action                                                                                                     |
| Rider Assigned Parcels                                                                                    | Booking; **Customer**; **Parcel**; **Delivery**: Status, Address; **Amounts**: To be paid, Delivery fee; Action                                                                                                               |
| Acknowledge Internal Transfers                                                                            | Reference; **Route**: From, To; Parcels; **Transferred**: At, By; Action                                                                                                                                                      |
| Internal Transfer History                                                                                 | Reference; **Route**: From, To; Status; Parcels; **Transferred**: At, By; Action                                                                                                                                              |
| Create Internal Transfer (parcel search)                                                                  | Booking; **Customer**; **Parcel**; **Storage**: Age (Aged badge), Fee; **Holder**; Action                                                                                                                                     |
| Storage Clearance requests, approvals and execution                                                       | **Parcel**: Booking (opens details), Tracking; **Customer**: Receiver, Sender; **Days**: Requested (executed days once executed), Accrued; **Request**: Amount (executed amount once executed), Reason, By; Status; Action    |
| Returns to Source (all three tabs) and the Sender Returns tabs on Waiting for Pickup and Receiver Cashier | **Booking**: Booking, Return tag; **Route**: From (destination), To (source); **Sender**: Name, Telephone; Parcel; **Amount**: Due, Handover (Awaiting Handover tab) or **Delivered** (completed views); Actions              |
| Rider Returns                                                                                             | Select; **Parcel**: Booking, Details, Content; **Customer**; **Delivery**: Address, Previous rider; **Amounts**: Delivery fee, To be paid; Status; Action                                                                     |
| Reverse Delivery Confirmation                                                                             | **Booking**: Booking, Tracking; **Customer** (receiver and sender); **Delivery**: Status, Confirmed; Action                                                                                                                   |
| Pending Rider Address and Fee Changes (Rider changes tab, Home Delivery Address Collection)               | Booking; Rider; **Request**: Address, Fee, Reason; Action                                                                                                                                                                     |

Layout notes:

- Searches on the parcel list endpoint (heavy-read pool) are still sent only on **Enter** or
  **Search**: Call Center Assignment, Pickup Queue, Delivery Cashier (both tabs), In Transit, Home
  Delivery Address and Dispatch, Create Internal Transfer. On Upcoming Handovers, clearing the box
  shows the full list at once. Discrepancies and the two transfer lists search while typing, as before.
- Call Center Assignment and Home Delivery Dispatch use the table's own row checkboxes; the
  selection is kept across pages, and **Assign selected (n)** / rider and **Dispatch Selected (n)**
  are in the page header. In Transit (receiving) keeps its own arrival selection column.
- Pickup Queue's Search does nothing until the branch turns on the pickup queue (the button used to
  look disabled). Before a search the table says the page does not preload parcels.
- Internal transfer pages show their counts in a summary strip. Users without
  `CanReadParcelInternalTransfers` see only the "Restricted" header. The history page's cancel form
  stays inline under the table.
- Upcoming Handovers no longer shows "Second receiver: Not added"; the action reads **Add Second
  Receiver** when there is none.
- Storage clearance lists search while typing (debounced, as the parcel list is not involved) and
  return to page 1 when the search, status filter or screen changes; the history screen keeps
  **Create Clearance** in the page header and its status filter in the toolbar.
- Sender returns (`GET /shipments/parcels/sender-returns`) search on **Enter** or **Search**,
  as before; the endpoint always returns 20 rows a page, so the page-size menu offers only 20.
  Clearing the box shows the unfiltered list at once, and search text is capped at 255 characters
  (the endpoint limit). Returns to Source keeps its three tabs above the table.
- Rider Returns and Reverse Delivery Confirmation search the parcel list on **Enter** or
  **Search**. Rider Returns keeps its rider selector in the toolbar and its bulk bar shows while
  rows are selected; changing page, page size or search clears the selection, as before.
- Home Delivery Address Collection has three tabs: **Awaiting collection**, **Collected** and
  **Rider changes** (pending rider address and fee change requests, 10 rows a page). The Rider
  changes tab shows the number of pending requests so they are not missed; Review works as before.
  (Changed 2026-12-10; the requests table used to sit above the address list.)
- Reverse Delivery Confirmation no longer shows the "lower bound" record total wording; the table
  footer shows the count the endpoint returns.

Sorting: the parcel list endpoint (`GET /shipments/parcels`) orders only by `createdAt`,
`trackingCode`, `bookingCode`, `pickupQueueNumber` and `id`; any other sort field is dropped and the
rows come back unordered. The old Delivery Cashier sorts (rider, address, delivery fee, to be paid,
delivery date) and Dispatch sorts (status, to be paid, delivery fee) therefore never sorted, and
their grouped columns are now not sortable. The call-centre list endpoint ignores sort entirely, so
its headers are not sortable. Known gap (unchanged): In Transit sends `booking`, `parcel` and
`consignment`, and Home Delivery Address sends `receiver`, `parcelDetails` and `toBePaid`, which the
endpoint ignores. Upcoming Handovers (`bookingCode`, `createdAt`) and Discrepancies sort as before. Storage
clearance, sender returns, rider returns and delivery reversal lists were never sortable and stay
so; the pending change requests table sorts in the browser by Booking.

QA:

1. Open each screen above: the header shows title and description, the grouped columns show the
   labelled lines listed, empty values show `-`, and the column menu hides and shows columns.
2. On each parcel-search screen, type a booking code without pressing Enter: no request is sent.
   Press Enter: one request; paging and page size keep the search.
3. Call Center Assignment: tick rows on two pages, **Assign selected** shows both counts; bulk
   assign and single **Assign/Reassign** still work; 2nd receiver actions follow
   `CanManageParcelSecondReceiver`.
4. Delivery Cashier: **Finalize** and **Return to Pickup** open the same dialogs; Upcoming
   Handovers tab appears only with `CanManageParcelSecondReceiver`.
5. In Transit (receiving): filters, page selection, **Mark Arrived (n)**, **Log Missing Physical
   Parcel**, edit and sticker/receipt print work as before.
6. Home Delivery Dispatch: select parcels, pick a rider, **Dispatch Selected**; Print and Send
   receipt still work. Rider Assigned: rider and list selectors, **Print List**, row Print.
7. Internal transfers: acknowledge a pending transfer, cancel one from history with a reason, and
   create one from search results with the Aged / Storage filters.
8. Stop the API and reload a screen: the table shows the load error with **Retry**.
9. Storage clearances: on approvals approve and reject; on execution execute, return and reject;
   on history filter by status and resubmit a returned request. Buttons hide after an action.
10. Returns to Source: switch tabs; **Receive at Source** (with `CanReadParcelIncoming` or
    `CanReadParcelScan`), **Review Details**, **Open in Receiver Cashier** (balance due and
    `CanCreateReceiverPayments`) and **Manage Reconciliation** work. Receiver Cashier opened from
    that link pre-fills and applies the booking search; **Collect and Deliver** prints the receipt
    and **Reprint Receipt** works on the receipts tab.
11. Rider Returns: select a rider, **Redispatch** one row and bulk redispatch; **Move to Pickup**.
12. Reverse Delivery Confirmation: search, **Reverse** with a reason of 5+ characters.
13. Home Delivery Address: review a pending address and fee change from the section above the
    list.

Shelf Picker Update and Call Center Assignment (sidebar **Parcel Assignment**) also show a
**Content** column with the parcel content recorded at creation (`-` when empty), next to
**Details**. Under the receiver, a row with a second receiver shows `2nd: <name> (<telephone>)`.

Both pages let staff add, change, or remove a parcel's second receiver without recording a call
outcome. This requires the dedicated `CanManageParcelSecondReceiver` permission (group
Deliveries); it is not granted to any role automatically, so an administrator must add it to the
roles that need it. Without it the action is hidden and the server returns 403. Shelf Picker
Update offers **Add Second Receiver** / **Change Second Receiver** in the row action menu; Parcel
Assignment shows an **Add 2nd Receiver** / **Change 2nd Receiver** button beside Assign. The
action appears only for parcels in Arrived at Destination, Customer Contacted, Returned to Office,
Awaiting Pickup, Home Delivery Requested, Address Collected, or Dispatched. Parcels already
handed over by a rider, delivered, or returning to source do not offer it.

The dialog requires a name and a ten-digit telephone that differs from the main receiver's, and is
prefilled with the current second receiver when one exists. The telephone is resolved like other
second-receiver entries: an existing company customer with that primary or secondary telephone is
linked as-is (its name is not changed); otherwise a new customer is created. When a second
receiver exists, **Remove Second Receiver** asks for confirmation and then clears it, leaving only
the main receiver able to collect. Adding, replacing, or removing clears second-receiver ID card
details and expires any pickup OTP or unused OTP verification issued for the previous second
receiver; the main receiver, status, call-center call state, and assignments are unchanged. Audit
events `PARCEL_SECOND_RECEIVER_SET` and `PARCEL_SECOND_RECEIVER_REMOVED` are recorded. Saving the
same customer again, or removing when there is none, changes nothing. These pages send no SMS or
email; customer notifications remain available only from the call outcome. The server rejects
parcels outside the staff member's company and destination branch. Web only; mobile has no
equivalent page.

Delivery Cashier separates its queues into **Finalization** and **Upcoming Handovers** tabs on
web and Electron desktop. **Finalization** is selected when the page opens and shows only
completed rider handovers for money receipt and finalization, including the existing Return to
Pickup action. Only the selected queue is visible. **Upcoming Handovers** is shown only with
`CanManageParcelSecondReceiver`; without it, only Finalization is available. Tabs support keyboard
navigation through the shared tabs component. Mobile screens are unchanged.

The **Upcoming Handovers** tab has **Upcoming handovers: second receivers**, showing Address Collected
and Dispatched parcels at the cashier's destination branch. Search by booking/tracking or sender/
receiver name and phone,
then use **Add Second Receiver** or **Change Second Receiver**. This uses the same permission,
validation, customer reuse, removal, card clearing, OTP expiry and audit rules above, without
requiring a separate `CanCreateCustomers` grant. The finalization queue remains separate and
only contains completed rider handovers. Staff must save the contact before the rider confirms.

Upcoming Handovers follows Super Search's grouped, labeled columns: **Parcel Reference** (booking,
tracking, consignment and any storage-fee badge), **Customers** (sender, main receiver and second
receiver, each with both available telephone numbers, plus Call Sender when applicable), **Parcel
Description** (details and content), **Route & Delivery** (stage, assigned rider, delivery address,
source branch/location and destination branch/pickup location), **Payment** (the same parcel value
and paid/to-be-paid display as Super Search, plus **Delivery fee** and **Delivery fee to collect**),
and **Dates** (created and received). Delivery fee is the configured charge; Delivery fee to collect
uses the server's outstanding delivery-fee balance, falling back to the configured fee only when
the balance is unavailable. A recorded zero balance stays zero. To be paid remains the parcel
principal amount shown by Super Search, separately from the delivery fee.
The delivery address is the home-delivery dropoff address; pickup location is separately labeled
and is not substituted for a missing address. Long names, descriptions and addresses wrap without
truncation; the shared table scrolls horizontally on narrow screens. Missing values show `-`, a
missing second receiver shows `Not added`, and a missing rider shows `Not assigned`. A missing fee
shows `-`, while a recorded zero fee shows `GHS 0.00`; missing/invalid dates show `-`.
**View Details** opens the shared parcel details dialog beside the existing second-receiver action.
These fields use the existing parcel-list response; no additional request per row, endpoint,
permission, money collection or handover rule is introduced. Finalization remains the first tab.

QA: open Delivery Cashier and verify Finalization is selected with no upcoming-handovers table
below it; switch tabs with the pointer and keyboard and verify only the selected queue appears.
Without `CanManageParcelSecondReceiver`, verify the Upcoming Handovers tab is absent. On narrow
and desktop widths, verify both tab labels fit and each selected table remains scrollable. Verify
search and pagination in each queue, second-receiver editing, finalization, and Return to Pickup
still work; a queue-load failure must retain that queue's existing error behavior.
Compare all grouped fields with Super Search and the parcel details dialog, including both phones
for all three customers, parcel content, destination address versus pickup location, delivery fee,
paid/unpaid/partial payments, rider and dates. Cover missing data, invalid dates, zero fees, long
unbroken descriptions/addresses, and a parcel without a second receiver; verify View Details opens
the selected parcel and saving a second receiver refreshes that row's contact information.

On mobile, Assigned Deliveries → Confirm handover asks **Who is receiving the parcel?**. The
assigned rider can select a linked second receiver or use **Add second receiver** when the parcel
has no second contact. Enter a full name and 10-digit primary mobile number. A matching active
customer at the same company is reused without editing their details. Saving adds the contact
to the dispatched parcel, clears any obsolete second-receiver verification and automatically
selects the new receiver. Send a code for that receiver if required, then collect their signature.
Saving the contact sends no code, posts no payment and does not complete delivery. The cashier
can replace a linked contact using Upcoming Handovers. Changing the choice clears the signature
on mobile, web, and desktop, including branches with OTP disabled.
Signed handover retains the parcel's authorized second receiver even when the main receiver
collects. `CanCompleteDoorstepDelivery` authorizes rider addition, selection and confirmation.
The rider can add a contact only while assigned to the dispatched doorstep delivery in their
company, with no pending delivery change or reconciliation block. A different contact already
linked by the time the rider saves returns 409 and asks for a refresh.
The server rejects a selected second receiver that no longer matches the locked parcel with
409, and rejects inactive or foreign-company customer IDs with 400. The rider must refresh,
reselect and capture a fresh signature. `RIDER_HANDOVER_RECEIVER_SELECTED` audit metadata
records the selected target and customer ID in the same transaction as signature and collection.
Existing web handovers without the selection field retain their contact-entry behavior.
If the branch requires OTP, the rider can send a code to either linked recipient without
waiting for the other recipient's resend cooldown. Verification is specific to the selected
recipient. The code must be entered within 10 minutes. After verification, the rider has three
hours to capture the signature and confirm handover on mobile, web or desktop. Reopening the
handover within that window restores verification for the same rider and receiver. After expiry,
send and verify a new code before capturing a fresh signature. A successful handover closes
both rider OTP sessions for the parcel.
On mobile, the signature pad appears after the required OTP is verified, which usually
scrolls the sheet and dismisses the keyboard. The pad re-anchors its touch origin at the start
of every stroke, so ink stays under the finger after the sheet moves. The sheet stops
scrolling while a stroke is in progress, so a vertical stroke is not cut off on Android.

QA: with a role lacking `CanManageParcelSecondReceiver`, confirm neither page shows the action;
grant it and add a second receiver on each page and confirm it appears under the receiver and in
Waiting for Pickup with no SMS sent; change it and confirm the old second receiver's OTP no longer
verifies; remove it, confirm the prompt, and verify the row no longer shows a second receiver;
enter an existing customer's telephone and confirm that customer is linked unchanged; enter the
main receiver's telephone and a nine-digit number and confirm both are rejected; confirm a
dispatched parcel remains editable until handover and another branch's parcel returns 404.
On mobile, add a missing second receiver as the assigned rider, verify the parcel stays dispatched
and confirm that the new receiver is immediately selected with no OTP or signature carried over.
Try saving as a different rider and after a cashier adds a different contact. Verify errors keep
the saved assignment intact. Repeat with branch OTP enabled and disabled.

Super Search on web, desktop, Android and iOS lists undelivered parcels before delivered parcels.
**Delivered by Office**, **Rider Given Parcel to Customer** and **Delivered at Home** belong to the
delivered group, matching Super Search's existing delivered-date display. Awaiting Pickup,
pending signature requests, returned parcels and other undelivered statuses remain ahead of them.
The API orders the entire matching set before pagination. Existing date or selected column order
is retained within each group, with a stable parcel ID tie-breaker. Delivered matches remain
available on later rows/pages. This ordering changes no parcel status, payment or permissions;
other operational lists retain their existing order.

QA: search a name or phone with older delivered parcels and newer undelivered parcels. Verify
undelivered matches come first, including when there are more matches than one page. Test both
office/home delivered statuses, a pending signature, column sorting, delivered-only filters and
mobile search refresh. Automated coverage: `tests/server/super-search-undelivered-first.spec.ts`.

All Parcels Super Search uses the same payment legend and places the matching colored indicator in
each Payment cell. A fully paid parcel shows only its **Paid** amount; a fully unpaid parcel shows
only its **To be paid** amount; a partial parcel shows both amounts. Zero rows for the inapplicable
payment side are omitted, while the declared parcel value remains visible for every result.
For parcels currently delivered by office or rider, the Payment cell also shows who paid the
principal: a blue `S` badge for a sender payment, a red `R` badge for a receiver payment, or both
badges when both contributed. These badges use non-voided principal payment records, not the
original payment plan; delivery fees, storage charges, and voided payments do not determine them.
If a delivered parcel has no recorded principal payer, the cell shows `Paid by: -`. Non-delivered
and returned parcels do not show payer badges. Badge titles spell out Sender and Receiver.

In Super Search, **Delivered D&T** shows the delivery record's completion time when available.
Office handovers and rider-given parcels may have no delivery completion record, so the page
uses the parcel's confirmation time for those delivered statuses. The same value appears in
parcel details. Non-delivered, returned, or reversed parcels show no delivered time, even if an
older delivery record retains a timestamp. If neither timestamp exists, the page shows `-`
rather than inventing a delivery time. QA: check office handover, rider handover before cashier
finalization, completed home delivery, a reversed/returned parcel, and a legacy delivered parcel
without either timestamp.

Super Search shows the rider for home-delivery statuses directly under the parcel status: under
the status badge in the web table, under the status in the shared details view's Overview tab
(every page; see [Parcel details and history](PARCEL_DETAILS.md)), under the status chip on mobile
result cards, and as the first row under the Parcel status in mobile details. **Created By** (the
parcel's creator) is shown under the status for every parcel in the same places. The rider is read
from the parcel's delivery record (`deliveries.rider_user_id`):

| Parcel status                                          | Label                   |
| ------------------------------------------------------ | ----------------------- |
| Home Delivery Requested, Address Collected, Dispatched | Assigned Rider          |
| Rider Given Parcel To Customer, Delivered at Home      | D By (web), By (mobile) |
| Returned by Rider                                      | Returned By             |

If the delivery record has no rider, the line shows `Not assigned`. Office-delivery and all other
statuses show no rider line. The rider shown is the one currently on the delivery record; if a
delivery was reassigned, only the latest rider is shown (earlier assignments are in the audit
log, not Super Search). QA: search a parcel in each status above and confirm the label and rider
name on web and mobile; search a dispatched parcel with no rider and confirm `Not assigned`;
search an office-delivered parcel and confirm no rider line.

Call-center assignment list and mutation failures display the message returned by the API, including
validation, permission, and rate-limit messages. If the response cannot be decoded, the web client
uses an operation-specific fallback. Authenticated rate limits are isolated by bearer credential,
so staff sharing a branch network do not consume one another's request allowance; unauthenticated
traffic remains isolated by client IP. A failed list request leaves the current table state intact.

- Web: `src/features/operations/parcel`, `src/features/bookings`, and related operations features.
- Server: `src/server/features/shipments`, `consignments`, `deliveries`, `pickup-queues`, `parcel-internal-transfers`, and `parcel-receiver-otp`.
- Mobile: `mobile/src/features/parcel-create`, `receive`, `operations`, and `rider`.

#### Shared table and page layout: cashier, search and consignment screens

These screens also moved to the shared table and list page. Requests, filters, sort keys, polling,
permissions, actions, dialogs and print are unchanged. Clients: web and desktop.

| Screen                            | Columns (group: lines)                                                                                                                                                                      |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Parcel Status (call centre)       | Booking; **Parcel**; **Customer**; **Route**; **Payment**: Receiver pays, Amount; **Status**: Call, Parcel status                                                                           |
| Reconciliation Cases              | Booking; **Case**: Type, Action; Status; **Correction**: Charge, Cashier, Effective; **Requested**: At, By; Action                                                                          |
| Rider Current Deliveries          | Booking; **Customer** (receiver only); **Parcel**; **Change**; Action. Expected delivery fee and to-be-paid totals in a summary strip                                                       |
| Sender Payments                   | Columns unchanged; legend and **Refresh** in the page header; 15-minute polling kept                                                                                                        |
| Super Search                      | **Reference**: Booking, Consignment; **Dates**: Sent, Created, Received, Delivered; **Customer**; **Parcel**; **Payment**; **Route**; **Status**: Status, Rider, Created by (storage badge) |
| Uncollected                       | Booking; **Customer**; **Age**: Days, Aged; **Storage**: Accrued, Owed, Start; **Parcel**; Action                                                                                           |
| Previous Consignments             | Consignment; **Route**: Source, Destination; Consignment Date; Parcels; Print Status; Action                                                                                                |
| Receive Parcels (manual search)   | Columns unchanged; scanner stays above the table                                                                                                                                            |
| Receiver Cashier                  | **Parcel** is the shared Details/Content cell; other columns unchanged                                                                                                                      |
| Shelf Picker Update               | Booking; **Customer**; **Dates**; **Parcel**; **Office**; Payment; **Status**: Status, Shelf picker; Action                                                                                 |
| Processed Parcels for Consignment | Columns unchanged; page split into filters, selection bar and hooks (was 847 lines)                                                                                                         |

In the **Booking** column of Home Delivery Address Collection, Home Delivery Dispatch, Internal
Transfers search and Uncollected, the booking code and the pickup office (location → office) sit
on separate lines, with any storage badge below. Before 2026-12-11 the code and office ran together
on one line (for example `KUD7161163TCircle Kumasi Office → Yellow House`).

Behaviour notes:

- Searches on parcel endpoints run only on **Enter** or **Search** (heavy-read pool): Reconciliation
  Cases, Sender Payments, Uncollected and Processed Parcels used to search about 3 s after typing.
  Super Search, Receive Parcels and Receiver Cashier still load nothing until a search. Processed
  Parcels still loads only on **Load Data**; a filter change waits for **Load Data** again.
- Load errors show inside the table with **Retry** (Reconciliation, Uncollected, Rider Current)
  instead of an alert above it.
- Sender Payments and Receiver Cashier show the page header (legend, Refresh) without an open cashier
  session; the table and dialogs stay behind the session check.
- Reconciliation keeps the `?search=` deep link.

QA: on each screen, page through, change the page size, sort where offered, search with Enter (and
confirm typing alone sends nothing), open every row action and dialog, print a consignment manifest
and a reprint, and check an empty list and a failed load (Retry).

#### Shared table and page layout: approvals, reassignment and details

| Screen                           | Columns (group: lines)                                                                                                                            |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Parcel Charge Approvals          | **Booking**: Booking, Tracking; **Customer**; **Charge**: Amount, Method; Reason; Status; **Requested**: By, At; **Review**: By, At, Note; Action |
| Shelf Pickup Reassignment        | Booking (pickup office, storage fee); **Customer** (receiver); **Parcel**; **Picker**; Action                                                     |
| OTP Approvals                    | Booking; Recipient; Destination; **OTP**: Requested, Status; Action. Workflow filter in the table toolbar                                         |
| Parcel details dialog → Payments | **Payment**: For, Paid by, Method, Receipt; Amount; **Recorded**: At, By; **Voided**: At, By, Reason. Voided rows stay struck through             |
| Rider History                    | **Delivery**: Status, Fee (sorts by parcel status)                                                                                                |
| Rider Current Deliveries         | **Delivery**: Address, Fee, between Parcel and Change                                                                                             |

- Charge Approvals, Shelf Pickup Reassignment and OTP Approvals keep their own 20-row paging (the
  APIs return no total; **Next** stays enabled while the server reports more). Charge Approvals
  still searches about 0.3 s after typing (not a parcel-search endpoint, 80-character cap). Shelf
  Pickup Reassignment searches on **Enter** or **Search** and still accepts `?search=`. OTP
  Approvals keeps submit search and its 30-second refresh.
- Load errors and empty states show inside the table. Shelf Pickup Reassignment's count no longer
  shows a "+" after a lower-bound total.
- No table: Financial Repair and Customer Corrections are single-parcel forms; the sender and
  receiver pickup queues are display boards. Their page layout is described under "Page templates:
  forms and queue boards" below.

QA: page forward and back on each screen, search, switch the OTP workflow, open **Review
correction**, **Reassign** and **Authorize without OTP**, and open a parcel with a voided payment.

#### Page templates: forms and queue boards

Layout only; requests, permissions, polling and business rules are unchanged. Clients: web and
desktop.

- **Parcel Financial Repair** (`/parcels/financial-repair`, `CanRepairParcelFinancialState`) uses
  the form page: a **Find parcel** section (booking or tracking code, at least 3 characters,
  **Review**), then a section titled with the booking code (tracking code, pickup office,
  **Full Details**, the four amounts, and the reason box, the "Repair unavailable" warning or "No
  repair needed"). **Apply repair** sits in the fixed action bar and appears only when the
  preview needs a repair and has no restriction; it stays disabled until the reason has 5
  characters.
- **Parcel Customer Corrections** (`/parcels/customer-corrections`) uses the form page: **Find
  parcel** (booking code, lookup error, parcel choice when several share the booking), then a
  **Correction** section with the parcel, customer choice and editor. **Save correction** sits in
  the fixed action bar and submits the editor form, so browser validation (required name,
  10-digit telephones, reason) and the disabled rules are unchanged. Users without
  `CanCorrectParcelCustomers` or `CanOverrideParcelCustomerDetails` still see only the permission
  message.
- **Queue Board (Sender / Receiver)** (`/parcels/pickup-queue/sender` and `/receiver`) use the
  page shell: the header keeps the title, description with the live-update note and **Refresh**;
  a summary strip shows **In queue**, **Next to call** (queue code) and **On hold**; a search box
  filters the loaded cards by queue code, queue number, booking, receiver or telephone in the
  browser (the next-to-call card is still chosen from the whole queue); a failed load shows the
  in-page error with **Retry**. The queue cards, their actions and the "pickup queues not enabled"
  notice with **Open Locations** are unchanged.

QA:

1. Financial Repair: review a parcel that needs a repair, enter a reason, **Apply repair** from
   the bar; review one that matches (no button, "No repair needed") and one with a restriction.
2. Customer Corrections: find a booking with two parcels, pick one, switch customer, save a
   name/telephone correction and a relink from the bar; an invalid telephone blocks the save.
3. Queue boards: the summary counts match the cards; search by queue code and booking; clear the
   search; hold a card and see **On hold** rise; stop the API and reload to see the error with
   **Retry**; with queues disabled, only the notice shows.

## Core Records

| Record              | Purpose                                                                                      |
| ------------------- | -------------------------------------------------------------------------------------------- |
| Booking             | Customer-facing shipment reference and commercial details.                                   |
| Parcel              | Physical item tied to a booking and tracking code. One booking can contain multiple parcels. |
| Consignment         | Group of parcels moved between branches or locations.                                        |
| Payment             | Sender, receiver, split, credit, or later-settled amount for a parcel or booking.            |
| Cashier session     | Shift context required for cashier-controlled collections.                                   |
| Delivery            | Last-mile assignment and delivery lifecycle.                                                 |
| Transfer            | Internal custody movement with acknowledgement.                                              |
| Reconciliation case | Controlled correction or exception record with review history.                               |

## Parcel Creation

The creation flow captures sender, receiver, destination, parcel contents, declared value, charge, payment responsibility, and operational options. Customer records can be found or created during the flow.

Important rules:

- Required customer and destination data must be valid before submission.
- Charges are validated by the server; the client must not be treated as the pricing authority.
- Payment responsibility can be sender, receiver, or split where that workflow is enabled.
- Sender-paid creation requires an eligible cashier and an active cashier session when payment is collected immediately.
- Credit settlement is available only when account and permission rules allow it.
- Multi-parcel creation processes each submitted parcel and produces separate tracking and print outcomes.
- The `callSender` option is available in web and mobile parcel creation and self-service officer
  completion. It follows the parcel into receiving workflows and prints as `CS` on stickers while
  preserving receiver name and phone. Staff must call the sender before receiver handover.

### Load errors on parcel and cashier lists (2026-11-13)

If their list fails to load, these pages now show the shared in-page error with the server's message and **Retry**, instead of a toast over an empty table:

- home delivery address, dispatch and rider-assigned;
- previous consignments;
- reconciliation cases;
- rider current and rider history;
- internal transfers history and acknowledge;
- uncollected;
- discrepancies;
- cashier sessions (open, active, history, close).

Nothing else on those pages changed, except **Rider delivery history**, which moved onto the list template (title, empty state and column menu).

### Web booking page layout (B-51, 2026-11-12)

`/parcels/create` uses the shared form template:

- page title and description;
- **Sender** and **Parcels** sections, with **Add Parcel** in the Parcels header;
- a bar fixed to the bottom with the payment note, **Print after submit**, **Cancel** and **Save Booking**.

**Unchanged:**

- the sender and parcel card fields;
- their inline validation;
- the charge policy;
- customer creation;
- the sender payment dialog, receipts, stickers and the request bodies.

Two additions:

- **Error banner:** when a save fails (a validation rule in the submit step or an API error), the reason also shows in a dismissible banner above the form. The toast is unchanged. The banner clears on the next save or on Cancel.
- **Unsaved parcels:** leaving the page with parcel details entered asks "Leave without saving?". The remembered sender and the fields the form fills in itself (`relatedStaffId`, location name) do not count. After a save or Cancel the parcels are empty, so leaving does not ask.

The per-parcel amount checks moved, unchanged, into `parcel-create-amounts.ts`. The messages are the same.

**Proof of no change:** the four baseline bookings in `tests/baselines/parcel-booking/` (1 and 3 parcels, sender and receiver paid) were run again on the new page against the testing database. All request bodies (IDs aside) and all eight printed sticker/invoice bodies (codes, times and QR graphics normalised) were identical. See `compare.py` there.

**Print after submit (fixed 2026-11-13).**

- **Default:** the box is ticked when printing is available (a sending or full cashier who may collect sender payments, with an open session) and unticked otherwise.
- **The fix:** cashiers can now untick it. Before, the print-preference hook re-ticked it immediately, because the checkbox and "auto-print the latest receipt" shared one state.
- **Persistence:** the choice is kept for later bookings until the page is reloaded.
- **Unticked:** a receiver-paid booking shows its receipts card without printing. In the sender payment dialog, **Pay and Print** still prints, since the button says so, and **Print Later** does not, as before.
- **Code:** the box is `printAfterSubmit`; the receipts card's auto-print is `autoPrintLatest`.

## Creation Print Decision

After creation, an eligible sending or full cashier can choose to print. The current document selection is:

| Settlement            | Documents selected after creation |
| --------------------- | --------------------------------- |
| Sender paid now       | Sticker and A5 receipt/invoice.   |
| Receiver to pay       | Sticker and A5 document.          |
| Zero charge or credit | Sticker only.                     |

Sticker quantity requirements and current implementation gaps are documented in [Parcel Printing](PARCEL_PRINTING.md).
Cashier-created credit parcels proceed directly to Processed after the credit charge is posted.
Legacy credit parcels still awaiting sender confirmation have zero cash due; confirmation/printing
must not create a principal payment. The server rejects principal collection for credit parcels,
including requests from older clients. Credit repayments belong to the customer credit account.
Credit receipts print an acknowledgement with **PAYMENT STATUS: CREDIT** and the amount charged
to the account; sticker verification labels the parcel **CREDIT**. Reprints load current recorded
payments rather than inferring payment from a zero receiver balance. Existing erroneous cash rows
must be reconciled before they stop appearing as paid. See the historical repair procedure and
QA scenarios in [Parcel printing](PARCEL_PRINTING.md#credit-printing-and-historical-repair).

## Operational Lifecycle

| Stage        | Primary capability                                                |
| ------------ | ----------------------------------------------------------------- |
| Created      | Search, inspect, print, and prepare the parcel.                   |
| Outgoing     | Assign or include parcels in an outbound consignment.             |
| In transit   | Track movement to the receiving branch or location.               |
| Receiving    | Scan and compare received parcels with the consignment.           |
| Incoming     | Resolve incomplete, unexpected, or discrepant receipts.           |
| Pickup queue | Make branch-collection parcels available to the receiver cashier. |
| Last mile    | Dispatch parcels to a rider and track delivery.                   |
| Completed    | Record pickup or delivery and final settlement.                   |

The server owns status transitions. Clients should request domain actions rather than update status fields directly.

The **In Transit (Sending Branch)** table provides independent **Print Sticker** and **Print Receipt**
actions for each outgoing parcel. Sticker copies can be selected before printing. These actions
use the same sticker and A5 receipt templates as the processed-consignment page,
including the parcel's sender/receiver, destination, payment responsibility, and authenticated
cashier name. Printing does not change transit or payment state. QA: print an outgoing sender-paid
parcel, a to-be-paid parcel, and a partial parcel; print each document separately, verify the
selected sticker copy count, and confirm the row remains in transit.

## Previous Consignment Reprinting

The web **Previous Consignments** page at `/parcels/consignments/history` retrieves persisted
consignments by one consignment date or an inclusive date range and rebuilds the A4 manifest for
reprinting. A single selected date is submitted as the same start and end date. Results show the
consignment number, source and destination branches, consignment date, active parcel count, and a
Reprint action. Search within the retrieved results is by consignment number.

Access requires `CanReadConsignments`. Agency users can retrieve and print only consignments whose
source is their authenticated branch. Head-office users can retrieve all company consignments or
filter by a source branch. Company and agency scope come from authentication rather than client
ownership fields. The printable manifest is rebuilt from the saved consignment and its active
items; removed items are not included. The system does not store a separate consignment-print flag,
so every saved, in-scope consignment in the selected range is available to reprint.

Dates must use `YYYY-MM-DD`, be valid calendar dates, and have an end date on or after the start
date. Invalid ranges are rejected without returning data. An unknown, other-company, or
out-of-scope consignment returns not found and does not open printing. Browser and desktop clients
use the existing routed A4 print flow; mobile has no previous-consignment reprint page.

## Consignment Receiving

Receiving supports scan-based parcel identification, completeness tracking, discrepancy recording, and confirmation. Staff can identify missing or unexpected parcels before completing the receipt.

### Pickup location and arrival consistency

Booking creation resolves destination pickup locations on the server inside the booking transaction.
An omitted location becomes the destination's only active receiving location; several eligible
locations require an explicit selection. A supplied location must belong to the parcel's company
and destination and be active and receiving-enabled. A branch with no configured active locations
retains branch-level receiving; a branch with active locations but none receiving-enabled is
blocked. Standalone parcel creation and explicit destination/location edits use the same resolution.
Mobile booking and web/desktop/mobile self-booking completion always require a valid pickup
location in the frontend. A sole location is auto-selected; several require a choice. Loading,
failed/empty lists and stale selections block submission; a failed lookup offers retry. The mobile
self-booking draft editor has the same requirement. Changing the destination hides stale options.
The backend's branch-level compatibility for old clients does not relax this frontend requirement.

Single, bulk and consignment receiving share one transaction-bound arrival operation. It locks
parcel rows, requires an undeleted, unconfirmed **In Transit** parcel with no stored receipt time,
resolves/validates the pickup location, and writes **Arrived at Destination**, `receivedBy` and
`receivedAt` together. Receiving at another branch/company returns 404. Already-received or
progressed parcels return 409, including legacy Awaiting Pickup parcels with an empty receipt
timestamp. Concurrent scans cannot overwrite a receipt or move calling/pickup/delivery backwards.
An invalid member rejects the whole bulk request; consignment item arrival rolls back with its
parcel update. Missing/ambiguous/disabled receiving locations return 400 without partial receipt.

Mobile **Confirm Arrived** uses `/shipments/parcels/:id/mark-received` and is disabled after a
parcel leaves the unreceived In Transit state. The server derives the receiver from authentication,
ignoring an older client's `receivedBy` value. Older mobile status-only `PATCH` arrival requests
are routed through the same receiving operation and permission checks. Arrival cannot be combined
with other edits in that legacy PATCH; save edits separately. These server protections apply to
web, desktop and older mobile clients after backend deployment; the new mobile button behavior
requires the updated mobile bundle.

Both single-parcel POST receipt and legacy status-only PATCH receipt use the authenticated
session's active company and branch, including a validated **Switch branch** selection. The
user's assigned/home branch is not substituted for that receiving scope. The saved receiving
actor remains the signed-in active user, and the user's branch assignment is unchanged.
Switching away from the parcel's destination makes receipt return 404 even if the user's
assigned branch is that destination. Company, deletion, status and duplicate-receipt checks
remain in force. This server fix applies to web, desktop and mobile after backend deployment;
it requires no client payload change or database migration.

These changes prevent new missing-location arrivals and repeat-arrival regressions. They do not
bulk-rewrite historical parcels or infer missing historical receipt timestamps. Use the reviewed
[maintenance repair](SYSTEM_MAINTENANCE.md#receiving-workflow-repair) for existing affected records.
Restoring a called parcel to Awaiting Pickup retains its call history; it should appear in Shelf
Picker Update rather than the default uncalled queue. The queue location/assignment rules remain.

Regression QA: create a booking without a location at a one-location destination; require a choice
at a multi-location destination; reject foreign/deleted/sending-only locations. Receive using web,
new mobile POST and old mobile PATCH; verify location, receiver and timestamp together. Rescan an
Awaiting Pickup parcel with a call marker and NULL receipt timestamp and verify 409 with no changes.
Repeat via a stale consignment item and a mixed bulk selection; verify complete rollback. Run
concurrent receipt requests and verify only one succeeds. Automated integration coverage is
`parcel-receiving-workflow.spec.ts` using only the empty local `vipex_receiving_workflow_test`
database with `RECEIVING_WORKFLOW_TEST=1`; its fixture refuses remote/other databases.
The same suite covers POST and legacy PATCH receipt after switching into the destination,
switching away from an assigned destination, foreign-company parcels and revoked switch grants.

### Receiving offices

A receiving office belongs to a pickup location. Under **Locations → Edit location → Receiving
offices**, location editors can add, rename and delete offices. Names are trimmed and must be
unique within the location, ignoring case. A sending-only or deleted location cannot be used
for receiving offices.

Use the trash button and confirm **Delete office** to permanently remove an unused office. A
parcel that still references the office blocks deletion, including a delivered, cancelled or
soft-deleted parcel. When the only unused office is removed, receiving records the pickup
location without an office until one is added. Migration `0098_receiving_office_deletion`
indexes parcel office references and keeps ordinary location saves from recreating a deleted
office. Enabling a location for receiving can seed its default offices again.

Migration `0097_receiving_offices` creates the office table and adds a nullable
`parcels.receiving_office_id` foreign key. It creates **Office 1–4** for the Anloga Junction
location in Kumasi and **Office 1** for other receiving-enabled locations. Locations first enabled
for receiving get the same defaults. The migration assigns existing parcels already held at a
known single-office pickup location. Existing parcels at Anloga Junction and parcels with no
recorded pickup location need staff to verify the office before assigning it. A change to the
parcel's destination or pickup location clears the previous office.

Single, bulk and consignment receiving save the office with the receipt. A sole office is
assigned automatically. For a location with several offices, select the actual office before
confirming arrival. In web Scan to Receive and web/mobile consignment receiving, select the office
before scanning or entering the code. For web bulk receiving, group parcels for a multi-office
location in a separate batch. Missing selections at multi-office locations, offices from other
locations and invalid receipt states leave the parcel and consignment checklist unchanged.
Legacy clients can still receive at single-office locations. Receiving at a multi-office location
requires a client that can send the office ID.

### Changing a parcel destination from Super Search

Staff with `CanChangeParcelDestination` can open **All Parcels Super Search → Parcel Details** on
web/desktop and select **Change Destination**. The dialog lists the company's active branches
(except the parcel's source branch) and each branch's receiving-enabled pickup locations. A reason
of 5–500 characters is required. The permission is company-wide: the actor does not need to be
signed into the source or destination branch.

Rules (enforced by `PATCH /shipments/parcels/:id/destination`):

- Any stage **before delivery** can move. What happens depends on where the parcel is:

  | Stage                    | Statuses                                                                                         | Effect                                                                                                                                                                                                                                                                                    |
  | ------------------------ | ------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | Before dispatch          | Created, Processed                                                                               | Destination/location change; removed from any consignment.                                                                                                                                                                                                                                |
  | In transit               | In Transit                                                                                       | Removed from its consignment so the old branch no longer expects it; stays In Transit. The new branch receives it with Scan to Receive / In Transit Incoming.                                                                                                                             |
  | At destination (forward) | Arrived, Customer Contacted, Awaiting Pickup, Returned to Office, Discrepancy, Aged in Warehouse | Forwarded: status returns to **In Transit**, `receivedAt`/`receivedBy`, shelf picker and call-center assignment are cleared and any open pickup-queue ticket is ended. The old branch physically sends it on; the new branch receives it normally and storage restarts from that arrival. |

- Blocked: delivered/confirmed parcels (Delivered by Office, Rider Given to Customer, Delivered
  at Home), Delivered to Sender, Cancelled, disposed parcels, Return to Source, deleted parcels,
  parcels in home delivery (Home Delivery Requested, Address Collected, Dispatched — record
  **Returned to Office** first), parcels awaiting a Receiver Cashier signature, parcels with an
  open reconciliation case or storage clearance request, and arrived parcels whose storage was
  already paid or waived (accrued-but-unpaid storage is dropped when forwarding).
- The new destination must be an active branch in the same company and differ from the source
  (use **Return to Source** to send a parcel back).
- The pickup location must be receiving-enabled and belong to the new destination. When the branch
  has exactly one receiving location it is chosen automatically; branches with several require a
  choice; a branch whose locations cannot receive is rejected.
- Moving to a different pickup location, or forwarding, clears the recorded receiving office. The
  charge, payments and receivers are **not** recalculated.
- The save is rejected if another user changed the destination or pickup location after the
  dialog opened; reopen the parcel and retry.
- Each change writes a `PARCEL_DESTINATION_CHANGED` audit entry with the stage (`phase`), previous
  status, previous/new branch and location, removed consignment, cleared office, previous receipt
  time and the reason, shown in Parcel History.

The action is hidden without the permission and on deleted parcels. The dialog explains what will
happen for the parcel's stage, or why it cannot move. Mobile Super Search does not expose this
action yet.

QA: with the permission, move (1) a Processed parcel on an open consignment, (2) an In Transit
parcel, and (3) an Awaiting Pickup parcel with a queue ticket. Confirm each leaves its consignment,
(3) returns to In Transit with the ticket ended and appears in the new branch's In Transit Incoming,
and Parcel History records the stage and reason. Verify rejection for a delivered parcel, a
Dispatched parcel, a parcel with paid storage, the source branch as destination, a stale dialog and
a user without the permission. Covered by `tests/server/parcel-destination-change.spec.ts`.

When a parcel changes offices, receiving staff at the destination can open **Super Search →
Parcel Details → Overview** on web, desktop or mobile, choose another office at the same
pickup location and select **Save office**. This also corrects the recorded office on a parcel marked **Delivered by
Office** or **Delivered at Home** if it already has an office. The save preserves the receipt and
handover records and adds the previous office, new office and staff member to parcel history.
If another staff member changes the office first, reopen the parcel before saving. A parcel
needs a valid pickup location. New office assignments require the parcel to be held there in
an eligible receiving status.

QA: correct the office on an awaiting-pickup parcel and on a delivered parcel with an office.
Verify the latest office and actor in Parcel History, the original receipt and handover records,
and that the former office can be deleted once its last parcel reference is moved. Verify that
an office at a different pickup location, a stale edit, and a new assignment on an already
delivered parcel are rejected.

Staff search results and parcel details show the location and office together, for example
**Anloga Junction → Office 3**, on web, desktop and mobile. This includes Shelf Picker Update,
Waiting for Pickup, Receiver Cashier (including signatures), Parcel Assignment, Call Outcome,
OTP Approvals, and pickup and receiving queues. Office labels outside Super Search are read-only.
Select the initial office when recording receipt. Search continues to use the existing booking,
tracking, name and phone fields. If the office is unknown or custody has moved away from the
pickup location, the response has no current office. Public tracking shows the location and
office names while the parcel is **Awaiting Pickup** and an office is recorded.

QA: save an office change in Super Search, then look up the booking in Shelf Picker Update,
Waiting for Pickup or Receiver Cashier as applicable, and Call Outcome. Verify that the result
and workflow dialog show the current office. Open Full Details from a workflow queue and
confirm the office is read-only there.

QA scenarios are in [Mobile QA](MOBILE_QA_SMOKE_CHECKLIST.md#receiving-office-qa). The receiving
workflow integration suite covers single-office defaults, multi-office validation and rollback,
reassignment, search and details, office management, and concurrent receipt and office deletion.

On web and Electron, **In Transit (Receiving Branch)**, **Shelf Picker Update**, and
**Parcel Assignment** have three tabs in this order: **All**, **Paid** and **To Be Paid**. They
open on **All** (changed 2026-12-10 at the owner's request; they used to open on Paid), which
sends no `senderPaid` value, so the list shows every parcel the page's other filters allow. Paid
sends `senderPaid=true` and To Be Paid sends `senderPaid=false`; the server rules are unchanged. Paid shows parcels with
no receiver principal due, including credit and exempt parcels. Credit rows display **Credit**.
To Be Paid includes a full receiver balance and a partial payment with a remaining receiver
balance. Each tab fetches and paginates its own results with the current search and page filters.
Changing tabs goes back to page 1 and clears any bulk selection on these lists. Existing branch,
location, status and queue restrictions apply to every tab.

Staff can mark a credit parcel arrived and complete office pickup or doorstep delivery while
the sender still owes the principal on their customer credit account. Receiving and handover do
not collect that principal. Accounts records repayments against the customer credit account.
Separate storage or doorstep fees still follow their collection rules, and existing OTP,
signature, receiving office and reconciliation checks still apply. Web, Electron and mobile use
the same server rules. Mobile receiving identifies customer credit in the parcel details.

QA checks that each of the three pages opens on All, that All's total equals Paid plus To Be Paid,
and checks the Paid and To Be Paid totals on all three pages using paid, fully receiver-pay,
partial and credit parcels across multiple pages. Switch tabs with a search and a bulk selection
active. Receive a credit parcel and complete a signed handover while the account balance is
outstanding. Verify that the ledger balance is unchanged and any separate storage fee is recorded
once. A direct attempt to collect the credit principal should return a conflict.

The web **In Transit (Receiving Branch)** list has optional Send Date, Source Branch, and
Consignment Number filters. Apply Filters combines them with the destination branch and in-transit
status, the text search, and pagination; Clear Filters removes only these three fields. Send Date
matches the consignment's creation date shown as **Sent** under Booking, using the selected Ghana
calendar day. Source Branch selects a branch in the current company. Consignment Number accepts
the displayed daily serial number or the full consignment code. A parcel without a consignment
cannot match Send Date or Consignment Number. Invalid dates and out-of-scope branches do not change
parcel state; the server rejects invalid date values and returns no rows for branches without
matching parcels. The outgoing list and mobile receiving scan flow do not expose these filters.

QA: Combine all three filters and a text search across multiple pages; verify the total count and
rows agree. Check a leap-day date, a non-existent date, serial and full-code matches, a source
branch with no matches, Clear Filters, and a parcel without a consignment.

On the web Incoming (In Transit) page, users can select parcels individually or select every parcel
on the current page, retain selections while paging, and mark up to 100 selected parcels as arrived
in one action. Incoming and outgoing transit tables use one **Route** column with four lines: source
branch, source location, destination branch, and destination location. Missing route values display
as `-`. The confirmation dialog lists the selected bookings before submission. The server
uses the authenticated user's company, receiving branch, and user ID; client-supplied ownership or
receiver identity is not accepted. Every parcel must still be undeleted, in transit, not previously
received, and destined for the authenticated receiving branch. Validation and updates run in one
database transaction, so an unavailable, out-of-scope, already-received, or concurrently changed
parcel rejects the whole batch without partial status changes. Successful batches set one shared
receipt time, move every parcel to `ARRIVED_AT_DESTINATION`, record the receiving user, and write a
batch audit event. Mobile receiving remains scan-based and processes one reviewed parcel at a time.

Mobile scan-to-receive accepts the current parcel tracking URL, a bare booking or tracking code, and legacy production payloads in the form `QR-<tracking-code>`. The client normalizes these formats before searching for an in-transit parcel at the authenticated user's destination branch. The overview count loads from the server when the screen gains focus and shows the server's total record count, not only the currently rendered page. An unreadable code or a code for another branch/status remains unmatched and does not change parcel state.

The mobile camera displays a high-contrast moving scan band with a solid center line and an active-scanner status while it is looking for a QR code. It starts on the device's neutral back-camera lens, supports pinch-to-zoom, and presents a Light toggle on devices with a torch. Staff should flatten reflective wrapping and change the camera angle to remove glare. Android production builds must set `VisionCamera_enableCodeScanner=true`; this bundles the ML Kit barcode model instead of relying on an on-demand model download. Changing this native property requires rebuilding and reinstalling the Android application. If a printed QR remains unreadable because of glare, small print, or label damage, the scanner card provides an in-place booking/tracking-code fallback. Parcel stickers do not print a human-readable code beneath the QR.

Scanner assistance does not make low-contrast stock compliant. New parcel QR codes require black
modules on an opaque white area with a full quiet zone. Existing blue stickers require a white
QR-only overlay label or manual code search; the camera must not be treated as a substitute for
correct label stock.

Thermal parcel stickers encode the compact `QR-<tracking-code>` payload rather than the longer
public tracking URL. The mobile scanner normalizes this payload before branch-scoped lookup. The
portrait sticker reserves a 22 mm black-on-white QR area, preserves square pixels during desktop
and browser printing, without additional text beneath it. Older or blurred stickers must be
reprinted; updating the mobile app does not alter an existing physical QR.

After detecting a QR code, mobile provides immediate haptic feedback, pauses further camera scanning, and covers the camera preview with a high-contrast progress overlay reading **QR detected — Finding incoming parcel…**. The overlay remains until the branch-scoped in-transit lookup succeeds or fails, preventing an ambiguous or apparently idle processing state.

From mobile parcel review, **Back To Incoming List** always navigates to the existing native scan-to-receive screen (`/(app)/receive`). It must not depend on browser or navigation history, reset the navigator, create a second camera screen, or open the desktop incoming-parcels page.

The native camera and code-scanner output exist only while the scan-to-receive screen is focused. Navigating to parcel review unmounts the camera and releases its session; returning mounts a fresh camera while preserving a stable `codeScanner` output configuration. Focus also clears stale scan-processing state. This prevents a dark preview and Vision Camera's `session/invalid-output-configuration` error on repeat visits.

If a native camera session still fails, mobile handles the camera error in-screen and presents **Restart Camera**. It must not expose the developer console error screen or leave staff with an unexplained dark preview.
The scanner also shows the native camera error message for support diagnosis, directs permanently
denied users to system camera settings, and recommends updating or reinstalling when the native
scanner runtime is missing. Android QR support is bundled in Vipex Mobile `1.0.18` and later; an
older installed APK must be replaced because JavaScript updates cannot add the native ML Kit model.

Branch controls can require:

- Pickup OTP before a receiver collects at a branch.
- Receiver OTP before a parcel is completed through the receiver workflow.

Both controls default to enabled for branches unless explicitly changed. OTP enforcement must occur on the server even if the UI also performs checks.

Mobile discrepancy capture supports an expected system parcel that is physically missing and a physical parcel without a system record. Mobile requires notes and a camera photo. The photo is uploaded with model type `parcel-discrepancy-evidence` and the created discrepancy ID. If photo upload fails after record creation, the client reports partial success and must not create a duplicate discrepancy.

## Parcel handover notes

Staff can attach a [critical handover note](PARCEL_HANDOVER_NOTES.md) to an in-transit parcel from All Parcels Super Search on web or Super Search on mobile.
Receiving, call center, pickup and cashier staff can open it from their parcel views. Delivery
clears the alert permanently and keeps the instruction on the record.

## Receiver OTP

- A newly issued receiver OTP is six digits and expires 10 minutes after it is requested.
  Previously issued codes use their stored expiry.
- Staff can close the confirmation, work on another parcel, and return to enter the original
  code. Web and desktop Waiting for Pickup and Receiver Cashier, and mobile Waiting for Pickup,
  reload the code's remaining time, channel, and phone selection for the reopened parcel.
  The code input stays available through the final second of the active session.
  Reopening does not send a new code. If the same staff member requested and already verified
  the code, the screen can also restore the unconsumed verification token during its validity.
- Staff can select the main or alternate recipient and the primary or secondary stored phone where available.
- Request, verification, and final action are separate server operations.
- Verification must be tied to the intended parcel and action; a valid code must not authorize another parcel.
- OTP failure must leave the parcel and payment state unchanged.
- The BMS/mNotify integration sends pickup OTP messages with `sms_type: "otp"` and the
  unscheduled JSON boolean `is_schedule: false`. The company's active default SMS provider
  and BMS main-wallet funds are separate from branch OTP toggles and ordinary SMS credits.
- Failed provider dispatch returns HTTP 503 instead of "OTP sent" and expires only the newly
  generated code. Staff can retry; a previous valid code survives a failed forced resend.
  Failed-send dispatch logs retain the diagnostic error. See
  [SMS dispatch diagnostics](NOTIFICATION_HUB_MODULE.md#application-sms-definitions).
- QA: test success, missing provider/configuration, provider rejection, transport exceptions,
  retry and failed forced resend. Verify 10-minute expiry and that reopening a parcel after
  switching to another restores its input and countdown. Verify the original code works before
  expiry, expired codes can be replaced, and stale responses do not appear on a different parcel.
- **Channel choice (WhatsApp):** when the `whatsapp_messaging` module is enabled and configured, the
  Receiver Cashier and Waiting for Pickup OTP sections show an SMS / WhatsApp toggle (default SMS).
  The request sends `channel`; the channel is recorded on `parcel_receiver_otps.channel`. WhatsApp
  delivery has the same accept-or-expire guarantee (503 if not accepted). Requesting WhatsApp while
  the module is off or unconfigured returns 400 without creating a code. Mobile Waiting for
  Pickup now offers the same optional channel choice; SMS remains the default and fallback.
  See [WhatsApp messaging](WHATSAPP_MESSAGING.md#pickup-otp-over-whatsapp).
- OTP codes are generated with `crypto.randomInt`.

### Admin approval without OTP

- On web and desktop, open **Operations → Pickup & Collection → OTP Approvals** with
  `CanAuthorizePickupWithoutOtp`. Choose Receiver Cashier or Waiting for Pickup and search
  by booking or tracking code. The queue shows the most recent unverified request per
  parcel, including expired codes, where the request still matches a linked receiver.
  The parcel must be Awaiting Pickup, with OTP required for the selected workflow and no
  pending signature. Receiver OTP requests are shared by the two workflows, so select the
  one the operator is using. A parcel with an active approval for that workflow drops out of the
  queue. It can reappear after the approval expires if the request is still outstanding.
- Select **Authorize without OTP**, verify the linked collector’s identity, and enter a
  10–500 character reason. The queue rejects a request that changed after the dialog was
  opened. **Parcel Details → Overview → Authorize pickup without OTP** is also available
  for an eligible parcel, including when no OTP was requested. Active destination-branch
  staff and head-office staff with this grant can approve parcels in their own company.
  Mobile Waiting for Pickup supports using an approval during handover. Approvers use the
  web or desktop page to issue one.
- The operator selects the same collector and uses **Check admin approval** in the matching
  workflow. Receiver Cashier is on web and desktop. Waiting for Pickup also supports the
  approval in the mobile app. Waiting for Pickup requires a collector signature when
  using the approval. Receiver Cashier follows the destination branch’s signature setting.
- Approval is valid for 10 minutes and applies to one parcel, workflow, branch, and collector.
  The latest approval for a workflow replaces earlier approvals for that parcel. Payment,
  outstanding balance, queue, reconciliation, and signature checks still apply. Issuance and
  use are separate parcel audit events. Successful payment or handover consumes the approval
  in the same transaction. The audit records the approver and the staff member who used it.
- QA: approve as one staff member and complete as a cashier without the approval grant.
  Check that stale, reused, wrong-workflow, and wrong-collector approvals fail, and that an
  unsuccessful payment leaves the approval available while valid.
- QA: request an OTP and confirm it appears in the queue before and after code expiry.
  Check that a verified request, a parcel with no request, and a different branch’s parcel
  are hidden from a branch approver. Confirm the grant is required even for a cashier, head
  office sees eligible parcels across the company, search matches the code, and only one of
  two simultaneous approvals from the same queue entry succeeds.

## Digital Receipt Delivery

With the `digital_receipts` module enabled, staff record how the customer wants the receipt
(Physical, SMS, WhatsApp, Email; it defaults to the customer's last choice):

- In the new-booking Receipts card, the Sender Cashier collect dialog, and the Receiver Cashier
  payment dialog (when the receiver pays).
- Home Delivery Dispatch has a per-row "Send receipt" action.

Unticking Physical in the Sender/Receiver cashier dialogs skips the automatic print. Digital sends
happen after the transaction succeeds and never roll it back. See [Digital receipts](DIGITAL_RECEIPTS.md).
Automated coverage: `otp-sms-delivery.test.ts`, `sms-provider-payloads.test.ts`.

### Hand over multiple parcels

In **Waiting for Pickup** or **Receiver Cashier**, select **Hand over multiple parcels** on
web, Vipex Desktop, Android or iOS. On mobile, open **Receiver Cashier** from the Operations
Hub. Search by the main receiver’s complete registered primary or secondary telephone, select
2–20 parcels, then send and verify one six-digit OTP. Ghana local and +233 formats match the
same number. Have the main receiver sign once and confirm receipt for the selection.

Waiting for Pickup lists settled parcels. Receiver Cashier lists parcels with principal or
storage due and shows the total at handover. Use an active cashier session to record Cash,
Telecel or Airtel payments. MTN Request-to-Pay remains available in the single-parcel cashier
workflow. Batch payments and receipt records are kept per parcel. Use **Receiver Cashier →
Delivered** to reprint individual receipts. Desktop can use a Topaz pad for Receiver Cashier
batch signatures. All clients can use the on-screen signing pad.

As soon as the batch OTP is verified on web or Desktop, the dialog automatically sends the
whole selected list to **Operations → Receiver Signatures** on Android and iOS (once per OTP
verification). **Sign here instead** cancels that request and returns to the local pad;
**Request signature on mobile** sends it again. If the automatic request fails, the dialog shows
the error and the button retries it. The receiver
reviews the list and signs once. The initiating dialog refreshes the signature preview every
four seconds, then confirms the exact selection. This works in both batch workflows and uses
their existing permissions. See [batch mobile signatures](RECEIVER_CASHIER_SIGNATURES.md#batch-handover)
for expiry, cancellation, rollout and validation rules.

The batch uses the staff member’s active destination branch and keeps each assigned shelf
picker. When some parcels have no picker, choose an active associate at your assigned location
for those parcels. Branches with pickup queues require a current-day ticket for every parcel.
Parcels with an existing Receiver Cashier signature request remain in **Receiver Signatures**.
The batch flow requires the main receiver, an OTP and a signature even at branches with optional
OTP or cashier signatures for individual parcels. Individual workflows support alternate collectors
and authorized OTP exceptions.

Each OTP is bound to the authenticated staff member, branch, receiver telephone, and exact set
of parcels and quoted balances. SMS is the default and configured branches can select WhatsApp.
Codes and verified proofs each expire after 10 minutes. Five incorrect attempts require a new
code. While a batch is open, another request to the same number at that branch requires a
60-second wait. Change
the selection before sending a new code. A failed provider dispatch leaves the previous issued
code available until it expires.

Confirmation marks all selected parcels **Delivered by Office** and ends their queue tickets in
one transaction. A changed receiver, balance, queue ticket or parcel status, invalid signature,
or open reconciliation case prevents the entire update. Search again when the selection changes.
Retrying a successful confirmation returns the original result without posting any additional
payments. Migration `0100_parcel_batch_handover` extends `parcel_receiver_otps` with batch
scope and completion fields. The delivery snapshot and audit history on each selected parcel
record the same batch ID. Audit history excludes the signature image and OTP.

QA covers exact telephone matching, permission and OTP isolation, leaving unselected parcels
awaiting pickup, concurrent retries, and rollback of all cashier charges when one ticket changes
in `tests/server/parcel-batch-handover.spec.ts`. The mobile smoke checklist also covers
on-device signature capture and confirmation.

### Receiver Cashier signatures

A destination branch can require a customer signature for Receiver Cashier handover.
The cashier requests a signature with a validated payment plan, the customer signs on mobile or a
Windows Topaz pad, and **Confirm Received** in Vipex Desktop records the payment and delivery
atomically before printing. Requesting or saving a signature leaves the receiver balance unpaid.
Older pending requests with existing payments confirm using those records without collecting again. See
[Receiver Cashier signatures](RECEIVER_CASHIER_SIGNATURES.md) for setup and failure handling.

## Pickup and Last-Mile Delivery

### Web Waiting for Pickup list (ERP layout, pilot B-50)

`/parcels/waiting-pickup` uses the shared list template and server table.

**Unchanged:**

- the verification dialog: OTP, shelf picker, receiver cards, second receiver and handover;
- the edit dialog, Request delivery, Full Details and handover notes;
- every API call.

**Changes:**

- **Search** filters as you type, after a 300 ms pause, instead of needing the Search button. Clearing the search returns to the queue.
- **Queue order:** branches with a pickup queue and no search sort by queue number, with column sorting off. While searching, or on branches without a queue, columns can be sorted.
- **No queue:** branches without a pickup queue load nothing until a search, as before, and show "Search for a parcel to start a pickup".
- **Row click:** clicking a row opens the verification dialog. Clicks on buttons and menus inside the row are ignored.
- **States:** load errors show in the page with Retry; there are empty states and a column menu.
- **One request shape:** every request has company, destination branch, the office-pickup statuses
  (Arrived at Destination, Customer Contacted, Awaiting Pickup), `pickupQueueTodayOnly: true` and
  `cashierCollectionRequired: false`. The queue filter is `hasPickupQueue: true` in queue mode
  without a search.

**Payment filter.** Since the 2026-12-09 office-pickup change on development ("Office pickup before
a call outcome" above), the list and every search show only parcels with nothing left to collect at
the cashier: no outstanding charge net of payments, no outstanding storage, no pending receiver
handover. Parcels with principal or storage due are handled in Receiver Cashier. The earlier split
(`senderPaid: true` for the queue list, decided 2026-11-12) is retired. The filter is built in
`buildWaitingPickupRequest()` in `use-waiting-pickup-list.ts`.

QA (web):

1. **Queue branch:** the list is in queue-number order. Search a tracking code: the result appears even without a queue ticket. Clear the search: back to the queue.
2. **Payment filter:**
   - A parcel with a receiver balance already paid at Receiver Cashier is in the list and in search results.
   - A sender-paid parcel with unpaid storage is in neither; it appears in Receiver Cashier.
   - An uncalled Arrived at Destination parcel with nothing due is listed and can be handed over.
3. **Branch without a queue:** the page asks for a search. Search by receiver phone and see the results.
4. **Row click** opens verification; Full Details, Edit and Request delivery from the row menu still work.
5. **Full handover:** OTP → shelf picker → confirm delivered. The parcel leaves the list.
6. **Backend stopped:** the in-page error with Retry appears.

Mobile Operations → Waiting for Pickup implements settled-parcel office handover with
scan/search, branch queue and OTP settings, shelf-picker selection, optional receiver cards
and the collector’s handwritten signature. The signed confirmation endpoint stores the
signature and collector in the existing delivery confirmation snapshot. Parcel history shows
who signed by receiver role. A delivery reversal clears the active snapshot and a new mobile
handover requires a fresh signature. See [Mobile Office Pickup](MOBILE_OFFICE_PICKUP.md).

### Customer names retained on parcels

Each parcel keeps the sender, main receiver, and optional second receiver names that were
associated with their customer IDs when the parcel was created. The customer IDs remain linked
for contact and customer-account operations. Editing a customer's profile name later does not
change the names shown on older parcel records, searches, consignments, delivery views,
receipts, or reports. If staff deliberately change a parcel's main or second receiver, the
parcel records the replacement customer's name at that change. Removing a second receiver
clears its stored name. Phone numbers and other customer contact fields still come from the
linked customer record.

#### Other Customer Booking

In web and desktop, open **Booking & Shipping → Other Customer Booking**. On mobile, open
**Other Customer Booking** from the Operations Hub or drawer. Enter the sender’s saved
10-digit primary or secondary telephone and choose the matching Business, Family, Friends,
Director or Staff profile. Each match shows its category. If there is no eligible match,
check the number or set up the sender in Customer Management before booking.

The sender must have one of those categories. Recipients can be from any category, including
Individual, and use the ordinary recipient lookup and creation flow. The page reuses each
client's Parcel Create workflow for parcel details, pickup location, payment and printing.
Business charges and credit eligibility follow the existing rules. Family, Friends, Director
and Staff continue to qualify for exemption. A Staff parcel requires an active receiving
employee at the destination. Changing the sender's phone clears its selection.

The page and its lookup and booking endpoints use `CanCreateBookingWithParcels`. Booking is
unavailable at head office. The API checks the saved sender type again in the booking
transaction. An Individual sender is rejected, and a concurrent category change requires
refreshing and trying again. The standard Parcel Create flow retains its current eligibility.

QA covers all five categories with an Individual recipient, a phone that only matches an
Individual, a shared alternate phone, an unavailable sender, a category change while the form
is open, Business charges and Staff employee selection. See
[Mobile QA](MOBILE_QA_SMOKE_CHECKLIST.md#other-customer-booking).

#### Editing customer names before parcel creation

On web/desktop parcel creation, an existing **Sender** and each existing **Recipient** have a
pencil icon in their card header. Enter a ten-digit telephone, select the matching customer,
then use the icon to edit the customer name in a popup before creating/processing the parcel.
Both primary and secondary telephone lookups are supported. Booking lookup uses the minimal
`GET /customers/lookup/booking-by-telephone/:telephone` endpoint under
`CanCreateBookingWithParcels`; it does not additionally require `CanReadCustomers`. Saving the
popup requires `CanUpdateCustomers`. The existing customer ID and primary number are retained;
web/desktop also retains its optional secondary-number editor. A name must trim to 1–255
characters. Saving the popup cannot submit/process the parent booking form. Failure leaves the
popup open and preserves the entered values; duplicate saves are blocked while pending.

Mobile parcel creation now has the same pencil action for both the selected sender and receiver.
Its popup edits the name only; customer ID and both telephone numbers stay unchanged. On save,
the selected match and displayed name update, including both roles when the same customer is
selected as sender and receiver. Failed updates keep the popup open. A missing
`CanUpdateCustomers` grant hides the action on both clients; unmatched numbers remain the
ordinary new-customer flow. The server continues to enforce company scope and record its
existing customer-update audit. Updating a customer profile name does not rewrite existing
parcel name snapshots. Future bookings capture the saved corrected name.

QA: edit sender and receiver names on each client before processing, including a number found
in the secondary-phone field and a customer selected for both roles. Confirm the new parcel and
sticker use the saved name and original customer ID, without a duplicate customer. Verify web
Save/Enter in the popup never creates a booking, a user without customer-directory permission can
use booking lookup with the proper booking/customer-update grants, missing update permission
hides the icon, and blank/long names or failed updates preserve the form.

#### Correcting a processed parcel's sender association

If a wrong sender telephone was used and the correct telephone already belongs to an existing
customer, use **Edit → Correct sender customer** from the source-branch Processed Parcels /
Consignment, In Transit Outgoing or Super Search flow. Enter the correct number, choose the
matching existing customer explicitly, enter a reason (5–1000 trimmed characters), and select
**Link selected sender**. Do not change the mistaken customer's telephone to a number already
owned by the correct customer. Both customer profiles remain unchanged; only this selected
parcel's `senderId` and saved sender name change. Other parcels, booking/tracking codes,
receiver association, status, charges and posted payments are preserved. Reprint the saved
parcel's sticker/receipt when an already-printed label needs the corrected sender.

`CanUpdateParcels` and `CanUpdateCustomers` are required. Candidate lookup and correction are
company-scoped and restricted to the authenticated source branch. A destination or third branch
cannot use this action. Exact primary/secondary telephone matching returns only customer ID,
name and the two numbers; no match requires checking the number, and multiple matches require
an explicit choice. Deleted parcels or inactive/foreign-company customers are rejected. The
server locks the parcel, checks `expectedSenderId`, verifies the selected customer still owns
the entered number, and atomically writes the association, sender snapshot and
`PARCEL_SENDER_CHANGED` audit with old/new IDs/names, number, reason and actor. A stale sender,
changed number, missing snapshot support or audit failure leaves the correction unsaved.
Selecting the current sender changes nothing.

A parcel with sender customer-credit ledger history is rejected with an Accounts reconciliation
message. This correction does not transfer debts, credit allocations or balances between
customers; posted ordinary payment rows have no direct customer ID and remain attached to the
same parcel. Existing sender-linked credit history must be reconciled through the accounting
workflow before identity reassociation. The feature introduces no schema migration and uses the
existing name-capture trigger. It is a web/desktop processed-parcel correction; mobile's name
popup is for pre-booking profile edits.

QA: correct a processed parcel to an existing primary or secondary phone customer and verify
its sender name/ID, unchanged profiles/other parcels, amounts, status and audit. Reject a stale
sender, deleted/inactive customer, foreign company, destination/third branch, missing permissions,
wrong number or credit-linked sender. Verify an audit-write failure rolls back the association.
Automated coverage: `parcel-sender-correction.spec.ts`,
`parcel-sender-correction-access.spec.ts` and `existing-customer-edit-dialog.test.tsx`.

#### Correcting a receiver from a parcel

The **Parcel Customer Corrections** page supports privileged company-wide sender, main-receiver
and second-receiver corrections by booking code until handover/delivery confirmation, including
after a closed call outcome. Separate grants control relinking and full contact editing. See
[Parcel Customer Corrections](PARCEL_CUSTOMER_CORRECTIONS.md) for scope, shared-profile effects,
OTP invalidation, migration `0095`, API and QA scenarios.

The **Edit** action on incoming in-transit parcels, Waiting for Pickup, Receiver Cashier,
and Shelf Picker Update, and on source-branch Processed Parcels / Consignment, In Transit
Outgoing and Super Search parcel details, saves a deliberate receiver-name correction on the selected parcel
and the linked customer in one transaction. The receiver ID stays associated with the same
customer. Other parcels for that customer retain their recorded names, including sender and
second-receiver names. Editing through Customer Management still changes only the customer
profile; it does not rewrite parcel history. Telephone-only edits preserve both the recorded
parcel name and any newer customer profile name. Contact telephone changes remain shared
across parcels because contact fields come from the customer record.

Web and desktop use `POST /v1/shipments/parcels/:id/edit-information`; mobile's incoming
receive-process screen uses the same operation. Parcel details/content changes and supplied
receiver corrections are atomic, including their audit records. The server scopes the parcel
to the authenticated company and destination branch, or to the source branch when the actor has
`CanUpdateParcels`. It rejects deleted parcels and a stale receiver ID, and requires the existing
workflow permission plus `CanUpdateCustomers` when
receiver fields are supplied. Invalid/blank names, malformed phones, a duplicate telephone
in either customer phone field, or a database write failure leave the entire edit unsaved.
Details-only edits do not require customer-update permission. No status, payment, receiver
association, second-receiver authorization, or shelf assignment change is part of this operation.

Source-branch staff use the row **Edit** action on **Processed Parcels / Consignment**
(`/parcels/processed`) and **In Transit Outgoing**, or **Edit** in **Super Search** details.
The shared form edits parcel details, receiver name and primary telephone. `CanUpdateParcels`
is required for these source actions; without `CanUpdateCustomers`, receiver fields are read-only
and details-only changes remain available. Both grants are needed to correct all three fields.
The source branch remains authorized after dispatch: the current workflow has no additional
status restriction. Source-branch read/incoming workflow grants alone do not authorize outgoing
edits. Another company, a third branch or a deleted parcel remains outside scope.

The former Processed Parcels routing/telephone dialog is retained under **Edit routing & contacts**
for destination, pickup/source location, sender phone and secondary-phone maintenance. The new
**Edit** submits the three requested fields in one atomic information-edit request. List/detail
caches refresh through the existing mutation invalidation. The form saves only changed fields,
retains entered values on failure, prevents repeated saves while a request is pending and keeps
the form's original values if a background list refresh occurs. No new mobile outgoing or
consignment editor is introduced; existing mobile destination receiving uses the same endpoint.

**Deployment requirement:** apply migration `0081_parcel_receiver_name_corrections` before
deploying the new endpoint and clients. It replaces the existing capture function so explicit
main-receiver snapshot corrections can persist, while ordinary parcel updates preserve the
snapshot and receiver-ID changes still capture the new customer's name. It does not backfill
or rewrite historical parcels. The migration has been validated locally. Live verification on
2026-10-13 confirmed migration `0081` in the ledger, an enabled parcel-name trigger, and a
function matching the migration exactly; no migrations remain pending on that verified database.
Session-only synthetic records confirmed that a parcel correction saves both receiver name and
details, other parcel names remain unchanged, and Customer Management renames preserve history.
No real parcel or customer records were changed during verification. Other environments must
apply `0081` before deploying the endpoint. Older clients still using customer-only PATCH calls cannot correct
a parcel's saved name and need the updated web/desktop bundle or mobile build.

If the new endpoint is running before migration `0081`, the old trigger discards the supplied
receiver-name correction. The endpoint returns 409 (`Receiver name correction could not be
saved; contact support`) and rolls back customer, parcel details/content, and audit writes.
This is a database/code rollout mismatch; retrying the same combined edit cannot succeed
until the capture function supports corrections. The read-only
`bun run scripts/check-parcel-assignment-schema.ts` check reports
`receiverNameCorrectionsSupported`, the active name-snapshot trigger, and pending migration tags.
Check the backend's actual database target: a localhost web URL does not imply a local database.
The former UI sent separate `PATCH /shipments/parcels/:id` and `PATCH /customers/:receiverId`
requests; that customer-only write did not correct a populated parcel receiver snapshot.

QA: create two parcels for one receiver, correct the name from one parcel, and confirm only
that parcel and the customer change. Rename again from Customer Management and confirm both
parcels retain their names in lists, detail, receipts, consignments, reports, and name search.
Try a phone-only edit after a customer rename; the profile name must remain unchanged. Repeat
on destination web/desktop edit screens and mobile receiving, and repeat at the source branch
from Processed Parcels / Consignment, In Transit Outgoing and Super Search. Verify details-only
source edits with `CanUpdateParcels`, receiver corrections with both grants, and reject source
read-only workflow grants. Reject missing permissions, another
company/branch, deleted parcels, a changed receiver ID, duplicate primary/secondary phones,
and invalid names/phones. A failed parcel write must roll back customer changes and audits.
Automated coverage is in `tests/server/parcel-information-edit*.spec.ts` and
`tests/utils/parcel-information-edit.spec.ts`. Persistence tests require
`PARCEL_INFORMATION_EDIT_TEST=1` and `TEST_DATABASE_URL` pointing to the empty local
`vipex_parcel_information_edit_test` database; they refuse other database targets.

#### Compact parcel tables

Shelf Picker Update stacks details above content in **Parcel**, and status above the shelf
picker in **Status / Shelf Picker**. Waiting for Pickup and Receiver Cashier combine parties
in **Customer**: receiver name on the first line, then smaller lines for the receiver phone(s),
any receiving staff and second receiver, and "Sender:" with the sender name and phone(s), in that order (labelled "From" before 2026-12-11).
Customer labels use Sender and Receiver everywhere: the simplified tracking sticker HTML returned
when a pending booking is confirmed also prints "Sender:" and "Receiver:" (before: "From:" and
"To:"). Route labels for branches, locations and staff holders, and date-range From/To fields, are
unchanged. QA: open Waiting for Pickup and see "Sender:" before the sender name in **Customer**.
Multiple phones use `/`. **Route** shows "source branch → destination branch" on the first line
and "source location → destination location" on a smaller second line (changed 2026-12-10 to the
two-line cell; a missing location shows `-`). Call-sender and storage-fee indicators, dates, payment amounts, and
actions remain available. These layouts apply to web and desktop; mobile keeps its native cards.
Location/route text wraps within a bounded column across shared data tables and native shared
tables, including report and attendance pages. See [Appearance System](APPEARANCE_SYSTEM.md).
QA: check long multiword and unbroken location names at narrow and wide window sizes, the
two-line party/route ordering, missing names/phones, both phone numbers, shelf assignments,
payment badges, and table actions. Automated layout coverage is in
`tests/utils/parcel-table-layout.spec.tsx`.

Parcel search matches the stored sender, main receiver, and second receiver names, case
insensitively and by partial name, as well as booking/tracking codes and the sender, main
receiver and second receiver primary/secondary phone numbers. Searching the name recorded on an older parcel returns that parcel after the
customer profile is renamed. A newer name only matches parcels that recorded that name.
If a legacy parcel has a null or blank name snapshot, parcel list, detail, search, rider
delivery, pickup queue, consignment receiving, discrepancy, and report reads use the linked
customer's current name until the snapshot is backfilled. A populated snapshot
always takes precedence, so later customer edits do not change recorded parcel names.
Mobile parcel search, rider, and receiving screens consume these server responses, so this
fallback requires a server deployment but no mobile app update.

Migration `0073_parcel_customer_name_snapshots` adds nullable columns and a trigger in a
short transaction. It does not update historical rows or add a table-wide default. Its
three-second lock timeout makes it fail for retry if the table is busy. The trigger captures
names for new parcels and fills missing names when older parcels are updated. Run
`bun run scripts/backfill-parcel-customer-names.ts --apply` after migration `0073` and before
deploying server code that reads the columns. The script updates at most 500 parcels per
transaction, pauses between batches, and can be rerun after interruption. Running it without
`--apply` checks whether work remains. A customer with a missing, blank, or cross-company
name stops the backfill; correct the data and rerun. Confirm the script reports completion
before deploying the new server. The database columns remain nullable during this rollout,
while the trigger fills names for every new parcel. Earlier names already overwritten in the
customer table cannot be reconstructed; the backfill freezes the names available when each
batch runs. The trigger covers web, mobile, desktop, self-service, and pending-booking flows.

QA: create two parcels for one customer, rename the customer between creations, and verify
each parcel retains its own name in search, detail, consignment print, delivery print, and
reports. Rename the customer again and verify neither parcel changes. Change a parcel's
receiver through the authorized workflow and verify its displayed name switches to the new
receiver while the audit records the change. Verify a customer from another company cannot
be attached to a new parcel. On a production-sized copy, verify migration `0073` completes
without a table-wide update, interrupt and rerun the backfill, then confirm no parcel has a
missing sender, receiver, or applicable second receiver snapshot. Keep the old server running
until the backfill finishes; apply the migration before starting the new server.
Search by each recorded sender, main receiver, and second receiver name, including partial
case-insensitive matches, and confirm the result count matches the displayed rows.
For a legacy parcel with a missing snapshot, verify the linked customer's name appears in
list, detail, mobile rider and receiving screens, and reports, and returns in name search;
after backfill, rename the customer and verify
the parcel keeps the backfilled name.

### Return to source branch

Destination staff with `CanUpdateParcels` can open an undelivered parcel in **All Parcels
Super Search** and select **Return to Source**. Enter a 5–500 character reason and any extra
return fee. The server checks the company, destination branch, and the parcel’s eligibility.
Arrived at Destination, Customer Contacted, Awaiting Pickup, Home Delivery Requested, Address
Collected, Returned to Office, and Discrepancy parcels are eligible. The server rejects a
same-branch return, deleted or delivered parcel, parcel in transit or dispatched, repeated
return, pending receiver handover, or open reconciliation case.

The request sets **Return to Source**, assigns a stable return tag, ends any active
destination pickup ticket, and records the reason and both branches in the original parcel’s
audit trail. The original booking, tracking code, and shipment stay together throughout.

At the original source branch, open **Parcel Receiving → Returns to Source → Awaiting
Arrival**, select **Receive at Source**, and scan or enter the parcel’s return tag. Staff with
`CanUpdateParcels` can enter an optional **Additional return charge (GHS)** before selecting
**Confirm Arrival**. The dialog shows the existing and combined return charges. Leave the field
blank or enter zero to keep the existing charge. Enter a non-negative amount with up to two
decimal places. The combined return charge is capped at GHS 99,999,999.99, and charge-exempt
parcels cannot incur a charge. Arrival and the charge save together and are audited. A repeat
arrival does not add another charge. **Awaiting Handover** shows the updated amount due and which
queue has the parcel. Staff can review the original booking and open reconciliation by booking
code if they have the relevant grant.

For a return with an amount due, staff with `CanCreateReceiverPayments` can select **Open in
Receiver Cashier** from **Awaiting Handover**. The link opens **Sender Returns** with the original
booking code already searched. Cashiers can also search that tab directly under their source branch.
The list refreshes when opened, when the app regains focus or reconnects, and when staff submit
the same search again.

| Amount still due at source                  | Staff action when the original sender collects                                                                                 |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Fully paid and no return fee                | **Waiting for Pickup → Sender Returns**. Verify the original sender’s identity, capture their signature, and confirm handover. |
| Fully paid with a return fee                | **Receiver Cashier → Sender Returns**. Collect the return fee.                                                                 |
| Unpaid transport balance with no return fee | **Receiver Cashier → Sender Returns**. Collect the outstanding transport balance.                                              |
| Unpaid transport balance and a return fee   | **Receiver Cashier → Sender Returns**. Collect the outstanding transport balance and the return fee.                           |

Receiver Cashier shows the balance, return fee, and total before collecting cash. The
cashier who verifies the original sender, captures the signature and confirms delivery
receives credit for the collection in their active session’s sales and closeout. Handover
sets **Delivered to Sender** on the original parcel and moves it to that history tab. The
new staff workflow is available on web and desktop. Mobile reads the status through the
shared parcel API.

Migration `0104` adds `parcel_return_handovers`, with one row per original parcel. It stores
who and when received the parcel, who and when handed it over, the sender and signature,
and the IDs of any principal and return-fee payments and their cashier session. Existing returns first appear in
**Awaiting Arrival**. Staff must confirm their physical location before recording arrival.
Historical deliveries without handover evidence remain available through parcel search.

QA: Run all four payment cases, including a partially paid transport balance. Verify
wrong-branch arrival, wrong return tag, missing arrival, stale balances, wrong sender,
missing signature, open reconciliation and a missing cashier session block the action.
At source, add a charge to a fully paid return and verify it moves to Receiver Cashier. Add a
charge to a return that already has one and verify the combined amount in Awaiting Handover, at
cashier collection, and on the receipt. Verify a scanner that sends Enter moves focus to the
charge field when available. Check blank and zero amounts, invalid decimals, the combined cap,
charge-exempt parcels, missing parcel-update permission, and concurrent arrival confirmation.
Verify an invalid charge leaves the parcel awaiting arrival and a retry cannot double the fee.
Use a second cashier session in the browser or desktop app to search for a return with an amount
due before arrival. Record arrival on another terminal, repeat the same search, then open the
direct link from **Awaiting Handover**. Check that both paths show the same booking and amount.
Verify the link is hidden without `CanCreateReceiverPayments` and the list is empty at the
original destination branch.
Confirm twice concurrently and verify one completion, one posting per applicable charge,
one audit trail, and the same booking and tracking identifiers. Check the completing
cashier’s sales and closeout. Compare original destination flows and confirm source
returns disappear from active queues after delivery. See `parcel-sender-returns.spec.ts`.

A return marked **Delivered to Sender** by mistake can be undone from the source branch. See
[Reverse a mistaken delivery confirmation](#reverse-a-mistaken-delivery-confirmation).

### Editing delivery fees and manually repairing cleared fees

Web and Electron desktop use the same **Edit Delivery Fee** button and dialog on Rider
Returns and Delivery Cashier. Cashiers can also open it inside the finalization dialog. Open
it, review the current configured fee and recorded payment/collection amounts, enter the
confirmed new fee in GHS and a reason, and select **Save Delivery Fee**. Saving changes only
the configured delivery charge; it does not record money received, change the address,
reassign a rider, or move the parcel to another status. Lists and the selected cashier parcel
refresh after saving, and the cashier payment defaults recalculate from the outstanding
balance. Finalization is disabled while parcel details are loading, refreshing, or unavailable.
Mobile has no staff fee-edit dialog; its rider screens read the updated charge on their next
refresh. Riders continue to request a reviewed address/fee change instead of editing directly.

`GET/PATCH /deliveries/dd/:parcelId/fee` requires an active non-rider staff account at the
parcel's company and destination branch, with `CanDispatchForDelivery`, `CanMarkDoorstepCalled`,
or `CanCompleteDoorstepDelivery`. The server derives company, branch, and actor from the
session. Eligible parcel states are Home Delivery Requested, Address Collected, Dispatched,
Returned by Rider, and Rider Given Parcel to Customer, with exactly one active doorstep
record. Missing/deleted or foreign-branch parcels, office delivery mode, completed/pickup or
other ineligible states, an open reconciliation hold, or a pending rider change request block
editing. Resolve the pending request before trying again.

Fees must be finite non-negative values with at most two decimal places, up to GHS 100,000;
a reason of 3–500 trimmed characters is required. The fee cannot fall below either the sum
of non-voided delivery fee payments or the rider's recorded delivery fee collection. The
request includes the fee and delivery update timestamp originally read by the dialog. A stale
value returns 409; use **Reload Fee**, review it, then save again. Updates lock the parcel and
delivery and write `DELIVERY_FEE_UPDATED` with old/new amounts, parcel ID and reason in the
same transaction. Audit failure rolls back the fee. An unchanged fee is a no-op.

Production inspection on 2026-10-10 found 40 zero-fee doorstep records with return history:
20 were still Returned by Rider, 3 awaited cashier finalization, 5 awaited office pickup,
10 were delivered by office, and 2 were delivered at home. These are candidates, not proof
of the original amount; approved fee-change records and rider collection fields contained no
recoverable amount for these candidates. The agreed repair is manual through the app for the
23 eligible active records, using customer/staff-confirmed amounts. No blanket fee or automatic
production mutation was applied. Deploy the fee-preservation fix and edit workflow first so
later returns do not erase restored amounts again. Office pickup does not require a doorstep
fee. Completed home deliveries need the existing supervised delivery-reversal/reconciliation
workflow before any fee correction; this dialog does not reopen them or alter posted payments.

`scripts/delivery-fee-repair/inspect.ts` runs read-only against `PRODUCTION_DATABASE_URL`,
then `MIGRATE_DATABASE_URL`, then `DATABASE_URL`, using the repository environment files.
It prints candidate counts/evidence keys and writes an inspection snapshot to
`/tmp/vipex-cleared-delivery-fees-2026-10-10.json`. The report contains booking/record IDs,
branch, state, current fee and paid fee, not an inferred replacement fee. Keep production
reports out of Git. Inspection does not change deliveries or payments.

QA: restore a zero-fee return to GHS 25, redispatch it, then verify rider and cashier amounts.
Restore a zero fee after rider handover directly from Delivery Cashier and collect it. Repeat
from its finalization dialog and verify refreshed payment defaults. Edit to zero when nothing
has been paid/collected, reject a reduction below paid or collected amounts, reject blank,
negative, excessive and over-precision inputs, require a reason, and verify concurrent edits
cannot overwrite each other. Verify wrong-branch, rider, missing-permission, deleted, office,
completed, pending-change and reconciliation-held cases are blocked. Cancel must save nothing.
Automated coverage: `tests/server/delivery-fee-edit.service.spec.ts` and
`tests/server/rider-return-delivery-fee.service.spec.ts`.

### Rider returns and reprocessing

When an assigned rider returns a dispatched parcel, the rider action sets the parcel to
**Returned by Rider** (`RETURNED_TO_OFFICE`, status 12) and records the delivery return time.
It no longer makes the parcel immediately available for office pickup. The return is atomic:
if either parcel or delivery update fails, neither state changes. A different rider, a parcel
that is no longer dispatched, or a missing delivery is rejected. The configured delivery fee
and address are preserved on return and on single or bulk redispatch/reassignment. The new
rider receives the saved fee and its unpaid balance; the delivery cashier sees the same fee
when finalizing the rider's customer handover. Previous non-voided delivery fee payments reduce
the outstanding amount, so returning a parcel does not create another fee or payment. An
explicit address/fee update still replaces the configured fee. Moving a return to office
pickup sets the active delivery fee to zero and preserves its previous value in audit history;
the doorstep fee is excluded from office settlement.
This applies to web and desktop cashiers and web/mobile riders through the shared backend.
Fees already erased by the previous return behavior are not automatically restored: the
old return audit did not record their amount. Staff confirm and restore the amount through **Edit Delivery Fee** on Rider Returns or
Delivery Cashier; address collection remains another option before dispatch. Do not infer
the original fee from principal charges or rider collections.
Return and reprocessing status changes are recorded in parcel audit history.

### Returning home delivery parcels to main-office pickup

Web and desktop use the same **Return to Pickup** action from Home Delivery Address
Collection, Home Delivery Dispatch and Delivery Cashier. Rider Returns retains its
**Move to Pickup** label and uses the same operation. A rider handover mistakenly marked
**Rider Given Parcel to Customer** can be returned by the delivery cashier before cashier
finalization, including cases like booking `KO3567556U`. This is a software workflow;
that specific booking has not been modified as part of this change.

Success moves the parcel to **Awaiting Pickup** at its existing destination branch and
sets the configured delivery fee to **zero**. It leaves the principal transport charge,
to-be-paid amount and recorded payments unchanged. Any outstanding principal is handled
by **Receiver Cashier** when the customer collects the parcel; this action does not collect
money or mark the outstanding principal paid. Normal pickup readiness, storage charges,
shelf-picker and receiver-verification requirements still apply.

The action clears parcel/delivery handover confirmation timestamps and actors, the active
rider completion timestamp, signature and declared rider collection fields. The previous
handover, delivery fee and declared amounts are retained in an audit snapshot committed in
the same transaction. The delivery retains its address and assigned rider as history and is
marked Returned to Office. It disappears from the applicable home-delivery list; both parcel
lists and cached parcel details refresh after success. Existing payments are neither voided
nor refunded. A future home-delivery request needs its delivery fee configured again.

The backend derives company and destination branch from the authenticated account and
accepts only active branch staff. Riders cannot use this staff correction. Permissions are
checked against the locked parcel state: `CanMarkDoorstepCalled` for Home Delivery Requested,
`CanDispatchForDelivery` for Address Collected or a completed rider return, and
`CanCompleteDoorstepDelivery` for an unfinalized rider handover. Wrong-company/branch,
missing or deleted parcels are hidden; invalid, already-picked-up, dispatched, returned-to-source
or finalized states are rejected. A completed delivery cannot be corrected through this action;
use the existing reversal workflow first. The old rider-return pickup endpoint delegates to
this implementation while retaining its Returned to Office status requirement. Mobile has no
new staff action; its rider return workflow continues to record returns for staff processing.

QA: exercise all four page actions and verify Awaiting Pickup, zero delivery fee, unchanged
principal/to-be-paid amount, payment history and address. For an unfinalized mistaken handover,
verify confirmation fields are cleared and its original signature/fee/declared collection are
in audit history. Confirm Receiver Cashier still collects outstanding principal at pickup.
Reject missing stage permission, rider accounts, foreign/deleted parcels, completed deliveries
and repeated requests. Race cashier finalization with return and verify exactly one succeeds.
Automated coverage: `home-delivery-pickup.rules.test.ts`,
`tests/server/home-delivery-pickup.service.spec.ts` and
`tests/server/rider-return-delivery-fee.service.spec.ts`.

Staff with `CanDispatchForDelivery` use **Last Mile Delivery → Rider Returns** to search and
page through returns at their own company's destination branch. The list (shared table; search
on **Enter** or **Search**) groups each return into these columns: **Parcel** (Booking, Details,
Content), **Customer** (receiver, telephone), **Delivery** (home address, previous rider: the
rider who brought the parcel back, `-` when none), **Amounts** (Delivery fee, To be paid),
**Status** (rendered from the parcel status as `RETURNED_TO_OFFICE`), and **Action** (a kebab
menu with **Move to Pickup** and **Redispatch**). Tracking code and return timestamp are no longer
shown as columns; the return time remains in parcel audit history. **Redispatch**
is disabled in the menu, with a hint to select a rider, until a rider is chosen in the **Rider
for redispatch** selector; **Move to Pickup** stays available either way. Staff can move a
returned parcel to **Awaiting Pickup** for office collection, or choose a rider and redispatch
it. Every row has a checkbox, and the header checkbox selects or clears the whole page (showing
a partial state when only some rows are selected; checkboxes lock while a reprocess or bulk
redispatch runs). Selecting rows reveals a bulk bar in the table toolbar with the
count, **Redispatch N to rider**, and **Clear selection**. The bulk button stays disabled, with
a hint, until a rider is chosen in **Rider for redispatch**; it calls
`POST /deliveries/dd/returned/redispatch-bulk`, which validates the rider once and then applies
the single-parcel redispatch rules to each selected parcel. The response reports partial
success: parcels that are stale, out of scope, missing a completed return, or held by an open
reconciliation case come back in `failed` with a reason and stay selected for review, while a
toast summarises how many were redispatched. Selection clears when the page or search changes.
Successful reprocessing removes the parcel from the active return list; old delivery return
history remains. Address-collected parcels continue to use **Dispatch Parcels**. The return list
is separate from **Returns to Source**, which is a different branch-to-branch decision. Web and
Electron desktop share this page and API; mobile riders can record returns but do not have the
reprocessing page.

QA: return a dispatched parcel from its assigned rider and verify status 12, return time,
removal from the rider's current list, and presence only in the destination branch's return
queue. Set a GHS 25 delivery fee, return and redispatch to a different rider, then hand over
to the customer: verify GHS 25 on the rider list and cashier completion dialog and collect
it successfully. Repeat through bulk redispatch and Dispatch Parcels reassignment, including
a second return. With GHS 10 already paid, verify the fee remains GHS 25 and only GHS 15
is collectable. Verify zero-fee deliveries remain zero, an explicit fee change survives a
later return, and Move to Pickup nullifies the saved doorstep fee for office collection.
Automated coverage: `tests/server/rider-return-delivery-fee.service.spec.ts`.
Verify wrong-rider and repeated returns fail without partial updates or fee changes. Confirm the row
groups show booking code, parcel details, parcel content, receiver name, telephone, home
address, delivery fee, to-be-paid amount, `RETURNED_TO_OFFICE`, and the previous assigned
rider, and that the **Redispatch** menu item is disabled with a rider-selection hint until a
rider is chosen. Move one return
to pickup and redispatch another; both should disappear from the return list and appear in
their corresponding workflows. Verify searching, paging, cross-company/branch isolation,
permission denial, missing rider selection, and a stale return that was already reprocessed.
Bulk: select several returns and confirm the count, the header checkbox partial state, and that
**Redispatch N to rider** stays disabled with a hint until a rider is chosen. Run a bulk
redispatch with one already-reprocessed parcel mixed in, and confirm the eligible parcels leave
the list and are audited and pushed to the rider, while the stale parcel stays selected with a
failure message. Clear selection, then change the page or search and confirm selection resets.

### Reconciliation hold on delivery

A parcel with a requested or approved parcel reconciliation case cannot be handed to a
receiver or marked delivered. The server returns HTTP 409 with “Parcel has an open
reconciliation case; resolve it before delivery” for office pickup, receiver cashier,
rider handover, doorstep completion, and delivery cashier finalization. The generic parcel
status update is subject to the same check. A duplicate-entry case also holds its linked
parcel. Home-delivery dispatch and rider assignment are blocked while the hold is active.
The check runs before collection in combined payment and delivery actions, so a blocked
attempt does not collect money or change delivery state. Execution or rejection of the
case clears the hold; approval alone does not. These rules apply to web, mobile, and
desktop clients through the shared API.

Reconciliation approval and execution remain available before customer handover, including
after the parcel has arrived at its destination branch, while it awaits pickup, and while
it is dispatched to a rider. The case list at a branch shows cases for parcels sent from
or destined for that branch. Creating a case can search parcels on either side of the
branch. A requested case requires an independent approver; an approved case may then be
executed. Office handovers, rider-confirmed handovers, and completed home deliveries
require finance exception handling and cannot enter this ordinary reconciliation workflow.

QA: raise a case for a parcel awaiting office pickup and attempt sender-paid pickup and
receiver cashier payment plus pickup; both must fail with HTTP 409 and no payment or
status change. Repeat for a dispatched parcel at rider handover, and for a parcel at
delivery cashier finalization. Verify both the primary and linked parcel of a duplicate
case are held. Approve the case and verify the hold remains. Execute or reject it and
verify normal delivery is available again when the parcel's other eligibility checks pass.
From the destination branch, find a parcel that originated elsewhere, raise a case,
approve it with a different user, and execute it after arrival but before handover.
Confirm the case appears in both the source and destination branch lists. Repeat with a
parcel awaiting pickup and a dispatched parcel. Completed deliveries must remain ineligible.

Shelf Picker Update offers **Request Delivery** for parcels eligible for office pickup, including
new arrivals with no recorded call outcome. Staff with
`CanUpdateParcelShelfPicker` may use it for a parcel in their own company and destination branch.
The server changes its status to Home Delivery Requested and ends its active pickup queue ticket
in the same transaction. The parcel then leaves Shelf Picker Update and enters the home-delivery
workflow. The server rejects requests for missing, deleted, out-of-branch, already confirmed, or
ineligible parcels and parcels with a handover in progress. This web and desktop action is unavailable on the
mobile Shelf Picker screen. QA: request delivery for an active ticket, verify the status and ended
ticket, and confirm the parcel is no longer in the shelf picker list. Retry from a stale row and
with another branch or missing permission; confirm each request fails without changing the parcel.

The Waiting for Pickup and Receiver Cashier parcel tables include a **Received** column sourced from
the parcel's persisted `receivedAt` timestamp. It uses the application's shared date/time format and
shows `-` when a timestamp is unavailable; the display does not alter queue eligibility or payment
behavior.

### Reverse a mistaken delivery confirmation

On the web, **Pickup & Collection → Reverse Delivery Confirmation** lists parcels delivered to a
receiver at the signed-in user's branch, and returns that branch delivered to the original sender. Search by booking, tracking, sender, or receiver; choose
**Reverse** and enter a reason of 5–500 characters. This reverses the customer delivery
confirmation; it does not undo branch receipt. The page and API require the dedicated
`CanReverseParcelDelivery` permission. Mobile does not currently expose this correction page.
An administrator must grant this new permission to the appropriate role before staff can use it.

For a return delivered to its original sender, only the original source branch can reverse it.
The parcel goes back to **Return to Source** and reappears under **Returns to Source → Awaiting
Handover** and in the Sender Returns tab of **Waiting for Pickup** or **Receiver Cashier**. Its
source arrival, return tag and return charge are kept. The transport balance and return fee
collected at that handover are voided, leave the cashier's sales, and become due again; earlier
payments stay valid. The old signature, sender, cashier session and payment IDs move to the
`PARCEL_DELIVERY_REVERSED` audit entry, and the next handover needs a fresh signature. The original
destination branch gets 409, and a second reversal is rejected. A legacy return without a recorded
handover also gets 409. Reversal is available on web and desktop only. QA: reverse a free return, a
return with a fee, and one with an unpaid balance; check the amounts due, cashier sales and history,
then deliver each again. See `tests/server/sender-return-reversal.spec.ts`.

New receiver confirmations save a pre-delivery snapshot on the parcel. Reversal restores that exact parcel
status and confirmation fields, reopens the pickup ticket that was active at confirmation, and
restores the linked delivery record's status, timestamps, and collected total. It voids only
payments created by that confirmation, preserving earlier recipient and sender payments. Credit
charges created by home delivery finalization receive offsetting adjustments; an allocated credit
charge requires finance review and blocks reversal. The parcel's stored to-be-paid principal
balance is recalculated from its charge minus all remaining active principal payments in the same
transaction. The payment badge, list amount, and cashier due then reflect that balance. A
confirmation snapshot is cleared after a successful reversal, allowing a later delivery attempt
to record a fresh one. The parcel's second receiver and ID card fields return to their
pre-delivery values. Older confirmations without a snapshot retain the legacy status fallback: office delivery
returns to **Awaiting Pickup** and home delivery to **Rider Given Parcel to Customer**; their
active recipient payments are voided as before.

Migration `0074_delivery_confirmation_snapshot` adds one nullable JSONB column and a trigger
that captures pre-delivery state for ordinary parcel status updates. It has no backfill or table
rewrite. Its three-second lock timeout makes it fail for retry if the parcels table is busy.
Apply it before deploying server code that records or reads snapshots. The
actor, reason, branch, prior state, and voided-payment count are audited. Missing, deleted,
other-branch, already reversed, or inconsistent home-delivery records are rejected without partial
updates. QA: reverse an office handover with and without a queue ticket, reverse a finalized home
delivery, verify confirmation-created payments are voided and the parcel is to-be-paid again,
verify earlier recipient and sender payments persist, and verify wrong-branch and repeat reversals
fail. Also test an office confirmation from a status other than Awaiting Pickup, home delivery
amount restoration, second-receiver/card restoration, a second confirmation after reversal, and
credit adjustment with and without an allocation. For an already reversed
parcel with a stale stored balance, run the single-parcel, audit-guarded SQL repair in
`scripts/repair-as7749418g-to-be-paid.sql` for booking code `AS7749418G`. Run it with
`bun run scripts/run-repair-as7749418g.ts`; the runner reads `DATABASE_URL` directly from `.env`.
It recalculates the balance from active principal payments and does not void or create payments.
Confirm its final SELECT shows the expected balance and the parcel list badge after refresh.
The script is idempotent and must be run against the intended database only. Notifications already sent
cannot be recalled.

For future stale To Be Paid values, staff with `CanRepairParcelFinancialState` can open
`/parcels/financial-repair`, search by exact booking or tracking code, review the current and
calculated amounts, and apply a reasoned repair. The API scopes access to the user's company and
branch, refuses currently delivered parcels, and recomputes the amount from parcel charge less all
active principal payments. Only this financial field is changed; the repair is recorded in the
parcel audit history. Extend this tool with explicit, separately previewed repair operations when
other repair cases are identified; it does not permit arbitrary status changes or SQL.

Production rollout for the pending parcel migrations: apply migrations `0073` and `0074`, run
`bun run scripts/backfill-parcel-customer-names.ts --apply` to completion, then deploy the new
server. Both migrations have short lock timeouts and leave existing parcel rows untouched.

Branch pickup uses queues for parcel readiness, cashier collection, payment where required, and OTP confirmation when enabled.

The Receiver Payment + Pickup Verification and sender-paid Pickup Verification dialogs show a
two-column skeleton while their required parcel, staff, card, location, branch, payment,
consignment, storage, queue, and receiver data load. Interactive form content and delivery actions
appear only after the required resources and derived form values are ready. If a required request
fails, the skeleton ends and the dialog displays a load error; closing and reopening retries the
resource queries.

Receiver-cashier principal due is the parcel charge minus all non-voided principal payments. The
stored `plannedToBePaidPsw` value is already reduced as principal payments are collected, so clients
and list queries must not subtract those payments from it again. For example, a GHS 150 charge with
a GHS 100 sender payment leaves GHS 50 available for receiver collection.

**Sender Payments printing:** after Collect Payment or receiver-pay confirmation succeeds, the
web/desktop client uses that completed cashier transaction for the first sticker and receipt print.
No second sticker-payment lookup is required. A failed collection does not authorize printing.
Initial unpaid bookings still require settlement; reprinting does not collect money again and
loads the current saved payment state. Partial receiver settlement prints TO BE PAID with the
remaining principal, even when `plannedToBePaidPsw` has already been reduced; full settlement
prints PAID. Approved credit prints CREDIT. These rules are shared by creation receipts, Sender
Payments, Consignments and outgoing In Transit print actions. Receipt-only jobs do not require
sticker verification; a sticker error in a combined job does not cancel a valid receipt.
Previously confirmed parcels also reprint from their existing recorded settlement, including
historical confirmations with no `processedBy`. The verifier's payment/credit query explicitly
correlates totals to the parcel and company; it must not read a valid saved collection as zero.
This query fix requires no repayment, reconfirmation, or financial-record backfill.
See [Parcel Printing](PARCEL_PRINTING.md#verified-sticker-payment-status) for failures and QA.

Storage settlement uses the parcel's persisted `receivedAt` timestamp. For legacy parcels where
that field is null, the earliest audited transition to `ARRIVED_AT_DESTINATION` is the effective
received time. The detail response and storage settlement use the same effective timestamp, so the
informational accrual and payable outstanding storage amount remain consistent. A parcel still
inside its grace period has zero payable storage; failed or voided storage payments do not reduce
the outstanding amount.

### Shelf-picker assignment

`POST /v1/shipments/parcels/:id/update-shelf-picker` accepts a required `userId` and persists the
assignment on the parcel. A successful response is `{ success: true, parcelId }`. The Shelf Picker
Update list must show the assigned staff member after refresh, and reopening the update dialog must
preselect that member. Pickup Verification and Receiver Cashier also preload the parcel assignment;
an older pickup-queue assignment is used only when the parcel-level value is absent.

This workflow is supported whether `usePickupQueue` is enabled or disabled. A missing parcel fails
with not found, and a failed write must not report success. The web and desktop clients share this
behavior. Mobile Shelf Picker Update shows the current queue code and lets authorized staff assign or replace the shelf picker.

Last-mile delivery includes dispatch, rider assignment, current deliveries, delivery history, rider change requests, and real-time updates. Mobile riders operate on assignments available to their authenticated account and branch scope.

Mobile call-center staff can call receivers, record call contact when authorized, and save confirmed doorstep addresses and delivery fees. Branch supervisors can approve or reject pending rider address/fee changes from mobile; branch and pending-state validation remain server-side.

The mobile assigned-call queue provides separate **Call receiver** and **Call sender** actions. Each
action opens the device dial pad with the corresponding primary telephone prefilled; an unavailable
telephone disables only its matching action.

### Office pickup before a call outcome

When a customer comes to collect, search by booking code, tracking code, telephone, or name in
**Receiver Cashier → Awaiting Pickup** if principal or storage is due, or **Waiting for Pickup**
if there is no amount due. **Arrived at Destination**, **Customer Contacted**, and **Awaiting
Pickup** parcels can be handed over at their destination branch. An arrival call or saved call
outcome is optional. Pickup leaves the call history as recorded, and the parcel moves to
**Delivered by Office** only when handover is confirmed. Preparing a cashier signature request
sets **Awaiting Pickup**, saves the earlier status for reversal, and puts the parcel in
**Receiver signatures**. The call center cannot change its outcome during that handover.

Shelf Picker Update and Reassign Shelf Pickup use the same arrival eligibility. On an uncalled
arrival, staff can assign or reassign a picker without recording a call. If the customer asks to
switch to home delivery, use **Request Delivery** on web or desktop. This closes open pickup
tickets and starts address collection. A single or bulk call outcome that switches a parcel from
office pickup to home delivery also closes its open tickets. A bulk save that includes a parcel in
a pending cashier handover returns a conflict and leaves the batch unsaved.

Where queues are enabled, issue today's ticket in **Pickup Queue** before handover. Follow the
branch's OTP and signature rules and resolve any blocking reconciliation or storage clearance.
The usual company, branch and permission checks apply. Parcels still in transit, in a home-delivery
workflow, delivered, or outside the destination branch are ineligible for this pickup flow.

Storage uses the effective receipt time, the company grace period, valid non-voided payments,
and executed waivers, including for parcels awaiting a call. A fully paid parcel with storage
still owed goes through Receiver Cashier. Web and desktop support this in the existing screens.
Mobile supports it in **Waiting for Pickup**, **Queue Management**, and the existing Receiver
Cashier batch handover. Mobile can also capture signatures for prepared single-parcel requests.

QA: Assign and reassign a picker for an uncalled arrival. Confirm its status and call history are
preserved. Search for an uncalled arrival with principal due, one with storage only due, and one with
no balance. Confirm the appropriate list and complete handover. With queueing and OTP enabled,
verify a missing, held, or expired ticket and a missing OTP block confirmation. Repeat with a
signature request and verify payment posts once, at final confirmation. Confirm no call outcome
is created and an in-transit, home-delivery, or other-branch parcel stays out of the list.

### Delivered receiver receipt reprinting

On web and desktop, **Receiver Cashier → Delivered** searches office-delivered parcels at the
cashier's destination branch. Use the existing tracking, booking, telephone, or receiver-name
search, then select **Action → Reprint Receipt**. Awaiting Pickup remains the default and retains
its outstanding-principal/storage and pickup-queue eligibility rules. The Delivered view removes
those eligibility filters so completed parcels remain searchable after the queue has ended. At
branches without a pickup queue, a search term is required, as in the existing cashier workflow.
Delivered rows show the office confirmation timestamp and offer only receipt reprinting, with no
payment, edit, or handover action.

Printing requires the existing active cashier session. The receipt data endpoint requires
`CanCreateReceiverPayments` and enforces company and destination-branch scope. Parcel search
retains its existing `CanReadParcels` permission. Missing/deleted/out-of-scope parcels, parcels
that are no longer office-delivered, a missing confirmation timestamp, or missing/voided receiver
payments cannot produce a receipt. Doorstep delivery receipts are outside this workflow. Mobile
has no delivered receiver receipt reprint screen.

The duplicate includes recorded non-voided receiver principal and storage payments, the office
handover date, receiver contact details, and a **DUPLICATE** label. It does not collect money,
change delivery state, or calculate new tax. See [Parcel printing](PARCEL_PRINTING.md) for the
existing storage-tax limitation and print failure behavior.

QA: deliver receiver-paid and partially sender-paid parcels, switch to Delivered, and search by
tracking/booking/phone/name. Verify the receipt total includes paid storage, excludes sender
payments and delivery fees, and prints DUPLICATE in browser and desktop output. Test storage-only
collection on a sender-paid parcel, ended pickup queues, pickup-queue-disabled branches,
pagination, and switching back to Awaiting Pickup. Verify unrelated companies/branches, missing
payments, reversed deliveries, and closed cashier sessions cannot print. A cancelled/failed print
must leave payments and delivery state unchanged.

### Parcel search performance

All parcel list pages (Waiting for Pickup, Receiver Cashier, Super Search and the other
`GET /v1/shipments/parcels` consumers) share one list query. In October 2026 a single search at
the busiest branch took 11–26 s in production. Measured with `EXPLAIN ANALYZE`, PostgreSQL JIT
compilation accounted for 5.0 s of a 5.7 s row query and 1.9 s of a 2.4 s count query, because
the payment and storage subqueries inflate cost estimates past `jit_above_cost`. Current
behavior:

- The shared app connection (`src/db/config.ts`) starts every session with `jit=off`. No query
  in the app recovers JIT's compile time; long reports that might benefit should set `jit` per
  transaction.
- App connections also use `max_parallel_workers_per_gather='0'` in the driver's startup options
  (PostgreSQL reports the setting as `0`). **The value must be a string:** Postgres.js filters out
  falsy startup values, so numeric `0` is silently omitted and leaves the database default in
  effect. The previous numeric configuration and diagnostic `--serial` flag did not actually
  disable workers; a passing lookup under that configuration was not proof the mitigation was
  active. A runtime integration test now checks three separate application connections with
  `current_setting`, rather than relying only on a source-code assertion.
  A production booking-code lookup
  from the reconciliation dialog reproduced PostgreSQL `53100`: a parallel plan could not resize
  an 8 MiB dynamic shared-memory segment (`No space left on device`), which the API correctly
  concealed behind its generic 500 message. Read-only booking lookups with the corrected string
  option report `parallel_workers: "0"` and return the expected parcel. This connection setting avoids that allocation
  without changing search filters, amounts, permissions or database records. Application-level
  row/count requests still run concurrently; only PostgreSQL parallel workers are disabled.
  This applies to all clients using the shared backend connection. Large analytical queries
  may run more slowly without parallel workers and should be measured separately. Deploy/restart
  the backend to establish connections with this setting; a frontend/mobile update alone does
  not apply it. No migration is needed.
- The row query and the count query run in parallel.
- Search reads only the parcel row (`parcelSearchCondition`, December 2026). Name terms match
  the trimmed snapshot when it is not blank, otherwise the linked customer through an ID
  subquery; phone terms match linked customer IDs whose primary or secondary phone matches.
  Neither the row query nor the count joins three customer records to filter. Results are the
  same set the joined search returned; `tests/server/parcel-list-search-equivalence.spec.ts`
  compares both over blank, whitespace, null, `%`, `_` and phone cases.
- **Search totals stop at 1,000.** When `search` is present, the count stops after
  `max(1000, offset + limit)` matches. If more exist, `totalRecords` is that bound and the
  response meta adds `totalRecordsIsLowerBound: true`; screens show "1,000+" (and "Page x of
  y+"). A page past 1,000 still counts far enough to be reachable, and `hasNextPage` stays true
  while more matches may exist. Lists without a search keep their exact total. Users narrow a
  broad search with a code, phone or full name instead of paging through thousands of matches.
- **Searches stop after 20 seconds.** A parcel list request with `search` runs its statements on
  one database connection with a 20-second statement timeout. A search that would take longer fails
  with a server error instead of holding a pooled connection; other requests are unaffected. No
  normal search comes near the limit (they finish in well under a second).
- Optional trigram indexes for search are staged in `ops/performance/` and are not applied by
  migrations; see the [deployment plan](performance/12-production-deployment-plan.md#parcel-search-trigram-indexes-staged-rollout).
  They change speed only, not results. Once all of them are valid, the API switches search to
  an index-friendly form within five minutes; `PARCEL_SEARCH_TRIGRAM=0` keeps the original form.
- The count query joins consignment tables for consignment filters and pickup queues for queue
  and picker filters. The queue join returns at most one row per parcel.
- When a filter needs the company's storage policy, the list loads it once and reuses it for the
  storage snapshot.
- Migration `0083_parcel_search_indexes` adds `parcels (company_id, destination_id, status)`
  and `pickup_queues (parcel_id)`, then refreshes statistics for both tables. Before it,
  branch/status lists scanned every branch's parcels in that status, and the pickup-queue join
  had only a partial (open-ticket) index.

Measured on production data (read-only, from a remote client, before the indexes): Awaiting
Pickup and Receiver Cashier searches dropped from 11–26 s to about 1.4 s round trip, with about
0.5 s of database time. Totals matched returned rows for status, cashier-collection, phone, name,
booking, consignment-number, rider-returned, pickup-queue and shelf-picker filters.

The Incoming in-transit **sent date** filter (`sentDate=YYYY-MM-DD`) matches parcels whose active
consignment was created on that UTC calendar day (`>= 00:00` and `< 00:00` next day). Until
October 2026 it failed before reaching the database with `ERR_INVALID_ARG_TYPE`: the day bounds
were `Date` values inside a raw SQL fragment, which the driver rejects. The condition now comes
from `incomingTransitSendDateCondition`, which uses typed column comparisons so the bounds are
sent as ISO strings. Invalid or non-calendar dates still return 400. QA: filter Incoming by a
day with sends and confirm results and total match; filter a day with none and confirm an empty
list; enter an invalid date and confirm the validation message.

QA: search a booking code, phone and name on Waiting for Pickup and Receiver Cashier at a busy
branch and confirm results in under 2 s with an unchanged result count; page through results
and confirm the total and page count stay consistent.
QA (search cap): search a common word such as a frequent first name at a busy branch on Super
Search, Receiver Cashier, Shelf Pickup Reassignment and Delivery Reversal; confirm the total reads
"1,000+" and the pager reads "Page 1 of 50+"; go to the next pages and confirm rows keep
loading. Search a rare name with fewer than 1,000 matches and confirm the exact total without
"+". Clear the search and confirm the unfiltered list shows its exact total. Older mobile builds
ignore the flag and show 1,000 as the total.

For reconciliation, test booking-code searches for both source-branch and destination-branch
matches and linked duplicate searches. Confirm the correct saved parcel/amounts are returned
without a generic 500 or a PostgreSQL `53100` log. The read-only diagnostic
`bun run scripts/check-parcel-booking-search.ts [booking-code] --serial` checks both query
directions against `CHECK_DATABASE_URL` (or `DATABASE_URL`), enforces read-only connections and
a 15-second statement timeout, and reports effective read-only, worker and JIT settings plus
counts/errors without customer details. With `--serial`, it fails if PostgreSQL does not report
zero workers. Code lookup is case-insensitive, and the search preserves the supplied casing.
Omitting a
code selects one existing non-deleted booking for the diagnostic. Without `--serial`, it uses
the database's parallel-worker default for comparison. Never interpret a passing sample as
verification of every production booking; repeat with the affected code when available.

Run the database-level regression with `POSTGRES_SESSION_SETTINGS_TEST=1 TEST_DATABASE_URL=<local-test-url>
bun test tests/server/postgres-session-settings.integration.spec.ts`; it requires a local database,
reserves three independent connections and verifies zero parallel workers and JIT off on each.

### Call Sender badge

**CS** signals that staff should call the sender before giving the parcel to the receiver. The
amber badge appears beside the receiver in web and desktop Super Search and In Transit. Other
staff views show it beside the receiver or parcel reference, including bookings, receiving
checklists, pickup and cashier queues, handover signatures, call-center and rider work, and
internal transfers. On Android and iOS, the parcel cards and staff handover screens show
**CS · Call sender**. Each view uses the saved parcel flag in its existing response.

Parcels with `callSender: false` or an absent flag render without the badge. A discrepancy for
which no parcel record exists also renders without it. The badge is a reminder and leaves
receiving, payment, signature, and handover rules in place.

QA: use one previously saved CS parcel and one unflagged parcel. Compare the same booking in In
Transit, Super Search, and parcel details on web and desktop. On Android and iOS, check Super
Search, receiving, office pickup, receiver signatures and rider history as the parcel progresses.
Check a mixed batch to confirm that only the flagged parcel shows CS. Verify the receiver name
and phone fields are still readable beside the badge at narrow widths.

### Storage fee indicator in parcel searches

Every web and mobile parcel search result backed by the parcel list API shows a
`Storage fee · GHS X.XX` indicator when the API reports an accrued storage charge greater than
zero. This includes Super Search, status, receive, transit, pickup, waiting pickup, receiver
cashier, delivery cashier, call-center assignment, shelf-picker update, home-delivery queues,
internal-transfer search, sender payments, uncollected, returned, and mobile Super Search results.
The amount is the storage still owed: the accrual from the company ageing policy and received
timestamp (including aged-warehouse parcels) minus storage payments and executed storage
clearances. After Finance executes a Clear All clearance the indicator disappears until new days
accrue; an approved but unexecuted clearance does not change it. Before 26 Nov 2026 the indicator
showed the gross accrual even after payment or clearance. Search rows with no accrued charge
remain unchanged. The indicator is rendered from the search response, so clients do not calculate
or mutate storage fees locally.

QA: search the same parcel in each applicable web result and in mobile Super Search before and
after the grace period. Verify the amber indicator and exact GHS amount match the API response,
including a parcel with a storage payment or waiver. Verify zero-charge, created, in-transit, and
delivered rows do not show a stale indicator, and verify pagination and empty results preserve the
existing search behavior.

### Storage fee clearance reconciliation

Web and desktop provide four separate pages under the **Storage Fee Clearance** menu:

| Page                                | Route                                   | Action permission                            |
| ----------------------------------- | --------------------------------------- | -------------------------------------------- |
| Storage Fee Clearance Requests      | `/parcels/storage-clearances`           | Read, request, approve, or execute clearance |
| Create Storage Fee Clearance        | `/parcels/storage-clearances/new`       | `CanRequestParcelStorageClearance`           |
| Storage Clearance Approvals         | `/parcels/storage-clearances/approvals` | `CanApproveParcelStorageClearance`           |
| Finance Storage Clearance Execution | `/parcels/storage-clearances/execution` | `CanExecuteParcelStorageClearance`           |

The requester enters positive whole days, a required reason (3–1000 characters), and optional
evidence (a link or reference, up to 2000 characters; this feature does not upload attachments).
The form shows current unpaid days, the daily rate, requested amount, and remaining days.
Days above the current unpaid balance are accepted for human review and shown with an advisory.
A parcel without unpaid storage accrual cannot start or resubmit a request. Only one open request
is allowed per parcel, including returned requests. Company and branch scope come from the
signed-in user: agency users can work with their branch's source or destination parcels; head
office can work company-wide. Deleted parcels are excluded.

**Clear all accrued days** snapshots the current unpaid storage balance, after previous valid
storage payments and clearances. Unpaid days are rounded up from outstanding amount / daily
rate; when a payment leaves part of a day unpaid, Clear All clears the exact remaining amount.
Entered days use days × daily rate. A partial clearance reduces the outstanding balance; further
storage continues to accrue normally until the parcel stops being eligible.

Creation moves the request to Pending Approval. An approver reviews it and moves it to Approved
for Finance. The requester cannot approve or execute their own request. Finance has a separate
final execution step. Approval does not change the fee balance. Finance can return an approved
request with a required review reason; only the original requester can edit and resubmit it,
which resets approval and sends it through the flow again. Approvers can reject pending requests;
Finance can reject approved requests. Rejection requires a reason and closes the request. A new
request must be created to start again.

**Status display and locked actions.** Each request list (requests, approvals, finance
execution) and the action dialog show a one-line coloured status with its meaning: Pending
Approval (waiting for an approver, storage still owed), Approved for Finance (waiting for finance
to execute, storage still owed), Returned for Review (requester must review and resubmit),
Rejected (closed, storage still owed), Executed (cleared, removed from the parcel storage
balance). Approve shows only for Pending Approval; Execute, Return for Review and Reject show only
for Approved for Finance. Executed and Rejected requests are final and show no action buttons.
After a successful action the row's buttons hide immediately, before the list refreshes. If the
request changed meanwhile (for example another finance user executed it), the dialog says so and
disables submit; the server still rejects the action with HTTP 409.

Approval checks that unpaid accrual still exists. Finance execution rechecks the latest balance,
rate, and requested amount. Changed Clear All days/amount, a changed rate, an amount above the
remaining balance, or no remaining accrual returns HTTP 409 without posting. Finance can return
the request for correction; execution never silently increases or reduces the approved amount.
Additional days do not block execution of an affordable partial request.

**Open clearance blocks receiver storage collection (from 26 Nov 2026).** While a parcel with
outstanding storage has a clearance request that is Pending Approval, Approved for Finance, or
Returned for Review, the Receiver Cashier cannot collect storage or hand the parcel over. The web
and desktop payment dialog shows an amber "Storage fee clearance in progress" warning with the
request status, disables the storage amount, hides **Request Clearance**, and disables the
confirm button. The server enforces the same rule (HTTP 409) when collecting receiver payments,
preparing a signature handover, and confirming a signed handover, so mobile, stale screens and
direct API calls are blocked too. Handover resumes once Finance executes the clearance (reducing
the balance) or the request is rejected. A returned request can only be resubmitted, so to abandon
it the requester resubmits and an approver rejects it. Parcels without outstanding storage are not
affected. This prevents the case seen on AO9728958R (25 Nov 2026), where storage was collected
and printed on the receipt 15 minutes after the clearance was approved but before Finance executed
it.

Execution locks the request and parcel and commits the waiver, accounting posting (when enabled),
executed status, and audit together. Concurrent or repeated execution cannot create a second
waiver. Missing required active accounting accounts (1300 receivable / 5180 waiver expense) or a
posting/audit failure rolls back execution and leaves the request approved. Searching, reviewing,
approving, returning, and reprinting do not deliver a parcel, collect payment, or post a waiver.
History retains actors, timestamps, reasons/notes, evidence, day/amount snapshots, and prior
approval cycles. Receipt reprints retain the documented DUPLICATE behavior.

Migration `0077_parcel_storage_clearance.sql` adds `parcel_storage_clearance_requests` and its
company/status/date, parcel/date, and unique-open-request indexes. Assign the new permissions
before users work with the pages. On the Permissions page all four appear together under
**Operations → Parcel Lifecycle → Storage Fee Clearance**. `CanExecuteParcelStorageClearance`
keeps its `Accounting` catalog group but is no longer listed under Finance → Financial
Accounting. Permission search only covers the active tab, so search from the Operations tab.
Only a System Admin role, or a role that already holds a permission, can grant it. The former direct storage-waiver API and cashier action are
removed. Mobile has no clearance screens; cashier settlement and storage indicators continue to
use the shared backend balance. This change does not apply the migration to deployed databases.

Automated QA: `parcel-storage-clearance.workflow.spec.ts`, `.finance.spec.ts`, `.routes.spec.ts`,
`.path-access.spec.ts`, and the clearance rules unit tests cover partial/above-balance requests,
no-accrual rejection, company/branch scope, requester separation, return/resubmit/reapproval,
rejection/restart, Clear All after prior clearance, subsequent accrual, stale execution conflicts,
receiver storage collection blocked while a request is pending or approved for finance,
parcel rows dropping the storage fee after an executed Clear All, final-status action locks,
permissions, the removed bypass endpoint, concurrent execution, balanced posting, and rollback
on accounting failure. Manual QA: check each page, search and pagination, evidence links,
current/unpaid/requested/remaining days, returned-request editing, and desktop navigation.

## Internal Transfers

Internal transfers provide a custody trail when a parcel moves between internal actors or locations. Creation and acknowledgement are distinct operations. History must preserve the sender, receiver, time, parcel, and resulting state.

Authorized operational auditors can export parcel lifecycle, consignment receiving,
and internal transfer evidence to trace the booking, active manifest arrival, and
transfer acknowledgement for a sample. Discrepancy and reconciliation case reports
use a separate read grant. See [Operational audit reports](AUDIT_EVIDENCE.md#operational-audit-reports).

## Reconciliation and Corrections

Reconciliation cases are the approved path for correcting controlled parcel, payment, or operational discrepancies. Corrections should preserve the original values, requested changes, approver, decision, timestamps, and reason.

Recent correction support includes original-session amount corrections so adjustments remain attributable to the session in which the transaction occurred.

### Undoing an executed case

Added 2026-12-17. A wrongly executed case can be undone from **Parcels → Reconciliation Cases**
with **Undo** on an Executed row. It needs `CanReverseParcelReconciliation` (granted separately
from approve and execute). The case moves to status 4, shown as **Undone**, and stays in the
list with its original request, approval and execution details.

What execution changes, and what Undo puts back:

| Execution did                                        | Undo does                                                           |
| ---------------------------------------------------- | ------------------------------------------------------------------- |
| Parcel set to Cancelled and soft-deleted             | Parcel active again at the status it had when the case was executed |
| Active consignment item unlinked                     | Relinked, unless the parcel has since joined another consignment    |
| Active payments voided                               | Un-voided only when **Restore the voided payments** is ticked       |
| Amount correction (Correct Amount in Original Shift) | Original charge and to-be-paid restored                             |

Rules:

- A reason of at least 3 characters is required; it is stored on the case, written to the audit
  log (`PARCEL_RECONCILIATION_CASE_REVERSED`) and shown as **Reconciliation case undone** in the
  parcel history.
- Leave **Restore the voided payments** off if the money was refunded to the customer. The
  option only appears when the case voided payments.
- Since 2026-12-17, execution records each parcel's earlier status, voided payment ids and
  unlinked consignment ids (`metadata.execution.parcels`). Cases executed before then have no
  record, so the dialog asks for the **Status to restore** (active statuses only: Created to
  Awaiting Pickup, Home Delivery Requested, Address Collected, Returned by Rider, Discrepancy).
  Check the parcel history (arrival, call attempts) before choosing. For these cases, voided
  payments are found by the case's void reason and the consignment by the unlink time.
- Undo is refused, with nothing changed, when: the case is not Executed or was already undone;
  the parcel was changed after execution (no longer Cancelled, or deleted for another reason);
  another active parcel uses the same tracking code; an amount correction's parcel no longer
  holds the corrected amounts or has been paid since.
- Undo does not cancel a replacement booking made for Void and Rebook. Cancel the replacement
  first, or the customer will have two active parcels.
- Audit evidence reports (`/reports/audit/operations/reconciliation-cases`) show undone cases
  with status Reversed; they are no longer counted as executed.

On 2026-12-17 production case `twqhjvtc9sit48k1f5jbqloy` (KUD4271483T) was undone with a
one-off script before this feature existed. Migration `0115` marks such script-reverted cases
(those with `metadata.reversal`) as Undone. Web and desktop have the Undo action; mobile does
not show reconciliation cases.

## Permissions and Branch Scope

- Menu visibility is not authorization; every server action must enforce its permission.
- Branch users operate within their assigned branch unless a permission explicitly grants broader scope.
- Cashier-controlled actions additionally require the correct cashier type and an active session.
- Mobile, desktop, and browser clients must receive the same server-side authorization result.

## Failure and Recovery

- A failed payment must not advance parcel delivery or pickup state.
- A failed OTP must not consume or complete the protected action.
- A failed print does not invalidate a successfully created parcel; the user must be able to reprint.
- Retried domain actions must avoid duplicate payments, duplicate parcel creation, and duplicate completion.
- Partial multi-parcel failure must show which parcels succeeded and which require retry.

### Recording individual call attempts

On web and desktop, use **Parcel Status (Call Receivers)**. On mobile, use **Call Center
Follow-up → Assigned calls**. Choose **Called** on an assigned parcel and select **Missed**,
**Unavailable**, or **Picked up**. Opening the phone dialer leaves the queue and call history
unchanged until the agent saves.

- **Missed** and **Unavailable** require an explicit next action. **Send arrival SMS and
  keep for follow-up** saves the result and sends the main receiver an arrival SMS.
  **Keep for follow-up** saves an open attempt. Both preserve parcel status. Staff can use
  **Send arrival SMS** on the saved attempt to send later or retry.
- **Picked up** requires a customer response note of 1–1,000 characters after trimming and a
  preference. **Office pickup** sets Awaiting Pickup. **Home delivery** sets Home Delivery
  Requested and sends the parcel to address collection. Both close the assigned call.
  **Keep for follow-up** preserves the current parcel status and keeps the parcel in the call
  queue. Pickup can still set a second receiver. SMS and email for answered calls start off.
  Select **Send SMS (optional)** to send one message to the main receiver.
- After address collection or dispatch, a picked-up call requires a note and an explicit
  choice to close the call and keep the delivery status, or keep it open for follow-up.
  Unanswered calls after those steps stay open and offer only follow-up. Completed
  deliveries are excluded from the call queue.

On web and desktop, **Parcel Status (Call Receivers)** has two tabs. **Uncontacted** (the default)
lists assigned parcels with no saved call result. **Contacted** lists assigned parcels with any
saved result (Missed, Unavailable or Picked up), both open follow-ups and closed calls, until the
parcel is delivered or otherwise leaves the call queue. Saving a first result moves the parcel from
Uncontacted to Contacted; forwarding it to another branch clears the result, so it starts again as
Uncontacted. Open follow-ups can still be called and selected for bulk outcomes from Contacted;
closed calls cannot. Search and the status and payment filters apply inside the open tab, and
changing tab returns to page 1 and clears the selection.

The assigned queue shows the latest result and response note. Mobile has no tabs yet: its queue
shows uncontacted parcels and follow-ups together, and **Include saved outcomes** adds closed calls.
The parcel history records call attempts with their
response notes and SMS choices. The server limits recording to the current assignee at the
destination branch and assigned location when applicable, and rejects stale attempt IDs.
The mark-only action, direct Return to Pickup action, and legacy call-outcome PATCH have
been retired. For **Bulk call outcome**, select parcels at the same routing stage, then confirm
that every selected customer was called and shares the same result, response note and next action.
The dialog shows the selected bookings and maximum SMS count when opted in. The batch saves
atomically and can send at most one SMS per selected parcel. Receiver changes remain per parcel.
QA includes a stale parcel blocking an entire batch, plus bulk saves with SMS off and opted in.

On web and desktop, **Call Outcomes** shows **Bulk call outcome** in the toolbar, enabled after a
selection. To work on one status at a time, choose **Awaiting Pickup (Office Pickup)** or
**Dispatched (Home Delivery)** from the **Parcel status** filter above the table, then select rows
or use the header checkbox to select all
open calls on the current page. The status filter applies before pagination and a search, filter,
or page change clears the selection. The bulk dialog counts selected parcels by status and explains
when Save is blocked because the parcels have incompatible next actions. Choose **Keep Awaiting
Pickup (Office Pickup)**, **Keep Dispatched (Home Delivery)**, or another status shown in the dialog. This keeps
only the previously selected parcels with that status, updates the table selection, and opens the
call fields for those parcels in the same dialog. For compatible selections, the dialog describes
what each next action does and shows the remaining requirement next to Save. On this dialog,
**Answered** means the customer picked up the phone.

**Print current page** opens an A4 call list for the displayed
page, including the booking, contact information, payment, parcel status, and latest call result.
The **Payment** column shows **Paid** when the parcel charge is settled or **To Be Paid** with
the remaining parcel charge in GHS, including any balance after partial payment. The printout
uses the planned amount when the current principal balance is unavailable. Credit and exempt
parcels display **Credit** and **Exempt** respectively.
When rows are selected, **Print selected** prints those rows. A print error leaves the list
available for retry. Printing creates no call attempt and makes no parcel update.

QA: Select a mix of Awaiting Pickup and Dispatched parcels and check for status counts and the
disabled Save explanation. Choose **Keep Dispatched (Home Delivery)** and verify the dialog and
table keep only the dispatched parcels already selected. Repeat with **Keep Awaiting Pickup
(Office Pickup)**.
In the list, choose either status and verify the header checkbox selects only open calls with
that status. Confirm that an answered bulk call with a
note, next action, and matching-call confirmation can be saved. Select eligible rows using the
header checkbox and deselect one. Print the selection and
check its booking codes and order. Clear the selection and print the current page after applying
a search or filter. On **Uncontacted**, save **Missed** for a parcel and verify it leaves that tab
and appears on **Contacted** with **Follow-up needed**. Deliver a contacted parcel and verify it
leaves both tabs. On **Contacted**, verify closed calls can appear on the
current-page printout and are skipped by bulk selection. Print a fully paid parcel, a parcel
with the full charge due, and a partially paid parcel. Verify the latter two show their
remaining parcel charges and credit and exempt parcels show their respective labels.

On mobile, **Operations → Call Center Assignment** shows who each parcel is assigned to. Staff with
`CanAssignCallCenterParcels` can use **Assign to staff** (or **Change assigned staff**) on one
parcel, or select parcels on the current page and choose **Assign selected**. The list offers active
staff at the user's branch and location, with a search box. Assignment saves as one batch: if any
parcel is no longer eligible, nothing is assigned and the error is shown with the selection kept.
Without the permission the screen stays read-only. QA: assign one parcel, reassign it, assign several
together, and confirm each appears in the chosen person's **Assigned calls**; sign in without the
permission and confirm the buttons are hidden.

Call Center Assignment sets the assignee while preserving parcel status. Reassignment of
an open call preserves its latest call attempt. Closed calls cannot be reassigned through
the call-center assignment endpoint. Migration `0107_parcel_call_center_attempt` adds nullable
`parcels.call_center_attempt` JSONB for the latest attempt ID, result, timestamp, SMS choice,
optional note, and preference. Existing parcel statuses and call markers carry forward.
`callCenterCalledAt` records a closed call, while open attempts have only the attempt timestamp.
Forwarding to another branch clears the active attempt and call marker for the new branch.

Parcel updates are saved before notification dispatch. Provider or contact failures are shown to
staff and the call remains saved. If mNotify could not confirm acceptance, check its delivery
report before resending. See [Notification Hub](NOTIFICATION_HUB_MODULE.md#call-center-integration).

### Finding collected delivery addresses

On web and desktop, **Address Collection** opens to **Awaiting collection**. Select **Collected**
to see saved doorstep addresses for your company and destination branch, newest collection first.
The list includes parcels that have progressed beyond address collection, such as dispatched
parcels. It uses the timestamp saved when staff collect the address and fee. Records without that
timestamp do not appear in the Collected tab.

Choose a **Collection date** to show addresses collected on that Accra calendar day. Search by
booking, tracking, or receiver also works with the date filter. Changing the date or search resets
the list to page one, and **Clear date** shows all matching days. A failed request shows a load
error. Opening the page and reading collected addresses require `CanMarkDoorstepCalled`.
The web and desktop pending tab uses general parcel search permissions. On mobile,
**Delivery addresses** is the pending collection queue.

For QA, collect addresses for bookings created in a different order and verify that **Collected**
lists them by collection time across pages. Dispatch one of them and confirm it still appears.
Check that the date filter includes midnight at the start of the selected day, excludes midnight
at the start of the next day, combines with search, and clears back to all dates. Verify that
records from a different destination branch and records without a collection timestamp are absent.

## Verification Scenarios

Call-center contacted pickup outcomes keep the parcel in **Awaiting Pickup** while
`callCenterCalledAt` records **Customer Contacted** separately. The parcel remains eligible for
pickup or delivery processing; only an explicit home-delivery outcome changes it to
**Home Delivery Requested**. This behavior is shared by web, mobile, bulk outcomes, and main
receiver changes. Migration `0072_contacted_parcels_awaiting_pickup` restores previously
received, unconfirmed, active parcels saved with the legacy **Customer Contacted** status to
**Awaiting Pickup** only when they have no active doorstep delivery or collected address. It leaves
deleted, unreceived, confirmed, and home-delivery parcels untouched; payment and
OTP checks still apply at handover. The assigned-call queue uses the closed-call marker, so pending attempts remain visible.
Verify a previously contacted, fully paid parcel can be found by booking code in Waiting for
Pickup and Shelf Picker Update, and one with an amount due can be found in Receiver Cashier.
On web, desktop, and mobile, verify a missed attempt and an answered follow-up stay assigned,
then record an answered pickup or home-delivery choice and verify the parcel leaves the queue.
Check that two saves from the same attempt produce one success and one conflict.
Verify a legacy Customer Contacted parcel with an active doorstep
delivery or saved address retains its status through the migration. Verify an unpaid parcel cannot
be completed without collection.

- Sender-paid, receiver-paid, split, zero-charge, and credit creation.
- Call-center list, single assignment, and bulk assignment failures display the nested API message;
  two authenticated staff behind one public IP have independent rate-limit quotas.
- Call-center assignment lists sender and receiver contacts, payment state, received D&T, unassigned
  rows before assigned rows across pages, and newest received rows first within each group.
- Bulk call outcome success for each of the three statuses, unauthorized request, out-of-scope or
  reassigned parcel, stale status, and concurrent change with no partial updates or notifications.
- Bulk SMS checked and unchecked; each outcome uses its configured single-parcel SMS template.
  Verify one request per selected saved parcel, main customer only, a maximum of four concurrent
  sends, and disabled form controls while sending. Missing phones, disabled notification hub,
  provider rejection, and lost responses show counts without undoing or resubmitting the batch.
- Mobile call-center receiver and sender call actions open the appropriate primary number, disable
  cleanly when absent, and do not substitute one party's number for the other.
- A paid parcel with outstanding storage appears in Receiver Cashier and not Waiting Pickup; after
  full storage payment or waiver it leaves Receiver Cashier and becomes eligible for Waiting Pickup.
- A fully paid parcel with no outstanding storage appears only in Waiting Pickup, even when its
  original receiver-payment plan was greater than zero; routing uses non-voided principal payments,
  not the original payment plan.
- Single and multi-parcel creation with partial failure.
- Consignment complete, missing, extra, and duplicate scans.
- Previous-consignment retrieval for one date and a multi-day inclusive range, empty results,
  reversed/invalid dates, agency branch isolation, head-office source filtering, an out-of-scope
  print request, a consignment with no active items, and successful A4 reprint.
- Web incoming batch selection across pages, select-all for the current page, successful bulk
  arrival, more than 100 selections, wrong receiving branch, already-received parcel, and concurrent
  status change with no partial updates.
- Incoming and outgoing Route cells show From branch/location and To branch/location without
  duplicate Source or Destination columns.
- Super Search payment cells cover paid-only, unpaid-only, and partial balances, including the
  matching legend indicator and omission of inapplicable zero-value rows.
- Super Search shows blue `S`, red `R`, or both on currently delivered parcels according to
  non-voided sender/receiver principal payments. Check no-payment delivered, pre-delivery,
  returned, voided-only, delivery-fee-only, and split-payment cases; none may claim a payer that
  the active principal payment records do not support.
- Super Search shows Assigned Rider / D By (mobile: By) / Returned By for home-delivery statuses on web
  and mobile, `Not assigned` when the delivery record has no rider, and nothing for other statuses.
- Mobile scan-to-receive with current tracking URL, bare code, legacy `QR-` payload, unreadable code, wrong branch, and non-in-transit status.
- OTP enabled, disabled, expired, incorrect, alternate recipient, and alternate phone.
- Pickup with and without receiver payment.
- Receiver-payment and sender-paid pickup dialog initial loading, cached loading, optional
  second-receiver/location data, completed form initialization, and required-resource failure
  without an endless skeleton.
- Split principal payment where a sender payment leaves a receiver balance, subsequent partial
  receiver payment, and voided/non-principal payments that must not reduce the principal balance.
- Storage settlement for a current `receivedAt`, a legacy null `receivedAt` with an audited arrival,
  grace-period zero accrual, and accrual reduced by valid storage payments or waivers.
- Shelf-picker assignment with pickup queues enabled and disabled, list refresh after assignment,
  reopening with the assigned staff selected, pickup-verification preload, receiver-cashier
  preload, and an unknown parcel.
- Call-center and shelf-picker assignment payment indicators for paid, to-be-paid, and partial
  parcels, including unchanged single and bulk assignment behavior.
- Rider assignment, change request, completion, and real-time refresh.
- Mobile call-only, address-only, and combined call-center permissions.
- Mobile photo evidence success and upload failure after discrepancy creation.
- Mobile supervisor approval, rejection, branch mismatch, and already-reviewed conflict.
- Internal transfer create, acknowledge, reject, and history.
- Reconciliation request, approval, rejection, and original-session correction.

The web Call Outcome queue uses server-side pagination. The selected rows-per-page value is sent as
`pageSize` to the assigned calls endpoint, and page changes send the corresponding `page` value;
`meta.totalRecords` and `meta.totalPages` drive the controls. Search resets to the first page, so
assigned calls beyond the first 20 rows remain reachable. QA: with more than 20 uncalled parcels
assigned to one call agent, select 50 rows per page and verify up to 50 rows load, then navigate to
the next page and verify the next server page is returned.

The Call Outcome queue also supports a server-side Payment type filter: All, Paid, To Be Paid, and
Partial. The filter uses the parcel charge and outstanding planned-to-be-paid amount, and applies
before pagination so totals and page navigation remain accurate. QA: verify each payment type across
multiple pages, including a split-payment parcel under Partial.

### Sender Payments confirmation print choices

On web and desktop Sender Payments, each collection/confirmation dialog starts with
**Print receipt** and **Print sticker** unchecked. The cashier must select at least one;
the confirmation button and submit handler block processing when neither is selected.
Receipt only prints the receipt (or receiver-pay acknowledgement), sticker only prints
the sticker, and selecting both prints both after successful processing. Opening another
confirmation resets both choices. Existing amount validation and automated MTN payment
confirmation requirements still apply. Failed processing does not start printing.
These choices control physical printing independently of optional digital receipt delivery;
mobile and the Create Parcel payment dialog are unchanged.

QA: Verify neither selected blocks confirmation; receipt only, sticker only, and both
produce exactly the chosen documents; clearing both disables confirmation again; reopening
starts unchecked; failed payment prints nothing; automated MTN still requires confirmation.

## Customer Charge Exemptions

Family, Friends, Director and Staff customers qualify new parcels for full charge exemption when either the sender or receiver has that type. Transport, delivery, storage and every other charge remain zero. Only Staff parcels require an active destination-branch HR employee as Receiving staff. Updated web/desktop and mobile booking and self-service completion support the selection; stickers show EXEMPT and the preserved staff name while keeping the office contact number. Historical unclassified zero charges remain distinct. See [Customer charge exemptions](CUSTOMER_CHARGE_EXEMPTIONS.md) for current rules, permissions, failure cases, migration rollout and QA.

## Booking options and parcel labels

Once activated, new parcels receive a 10-character booking reference with the source branch
initial, approved sending-location code, Accra month code and six random characters. Existing
booking codes stay valid through this transition. See the [booking reference rollout](BOOKING_REFERENCES.md)
for configuration and how to resolve a historical duplicate during receiving.

On web and mobile, staff can select **Home delivery** during regular parcel creation and staff
self-service completion. The booking flag is saved separately from status. Single and bulk
receiving still record arrival, the receiving office and the receiver responsible for the scan.
The flagged parcel then starts in Home Delivery Requested, ready for the address and fee to be
entered. Other parcels enter Arrived at Destination. CS is a separate call-sender instruction.
Sender and receiver names and telephones stay with their respective customer records.

Mobile booking accepts a split whose sender share is above zero and below the total. The sender
cashier collects that share using the existing deferred payment flow. The receiver balance is the
remainder after the sender share. Both amounts are calculated in pesewas.

## Location pickup queues and shelf work

Enable **Use pickup queue** under Locations for each receiving site. Migration
`0102_parcel_booking_and_location_queues` copies the former branch opt-in to its existing active
receiving locations. New locations default to disabled. The server uses the parcel's assigned
receiving location for ticket requirements. Branch operation settings indicate whether any
receiving location has opted in.

Tickets follow the Ghana operational day, starting at midnight UTC. Paid tickets use
`P-MM-DD-serial`. To-be-paid tickets use `T-MM-DD-serial`. The serial is padded to three digits
and starts over each day at the branch. The same parcel can receive a fresh ticket when the date
changes. Generating it ends the prior open ticket and retains the old record. Same-day requests
reuse an open ticket for the same location. A pickup office, location and original issue date
remain available on their respective records.

On mobile, choose a pickup location, then search by queue code, booking, customer or phone.
**Issue queue ticket** is available per eligible parcel in the search results. Staff can issue
tickets for several parcels even while earlier tickets are awaiting SMS or customer handover.
Each parcel has its own pending action, and retrying the same parcel reuses its current ticket.
**View ticket** shows whether SMS was sent, failed, or could not be confirmed. Copying and
sharing use the saved ticket’s pickup location and contact.

Mobile Queue Management, web and desktop queue boards, and Shelf Picker Update receive saved
queue changes over the authenticated live connection. The app displays an in-app assignment
notice to the assigned picker. Shelf Picker Update shows the branch queue, and staff can
switch to **My assignments**. Reconnect refreshes open boards, with a 15-second fallback
while the live connection is down. The mobile board identifies **Next to Call** at each visible
pickup location, skips held tickets in waiting totals, and keeps loaded cards during refresh.

On web and mobile, add a second receiver from the ticket preview or queue board. Holding a
ticket requires a comment and blocks handover until staff resume it. Shelf picker assignments
remain linked to the original parcel and current ticket. The existing shelf-picker permission
and destination branch/location staff validation apply. Use Find Customer to reuse an exact
stored telephone match.

Migration `0105_pickup_queue_live_updates` installs transaction-scoped PostgreSQL notifications
for queue tickets, relevant parcel changes and targeted shelf assignments. Apply the migration
before starting the updated server. The mobile assignment notice appears while the app is active.

QA: Open the mobile and web boards and Shelf Picker Update simultaneously. Issue tickets
for multiple parcels belonging to one receiver and leave each parcel open for pickup.
Verify distinct numbers, reuse on retry, SMS failure feedback and correct shared pickup
location. Filter two pickup locations, look up a queue code directly, hold, resume, assign
and reassign a picker, and complete a handover. Check the cards update without manual
refresh and only the assigned picker gets the notice. Drop and restore the live connection
and verify the fallback and reconnect refresh. Check Android sharing and signing.

## Return tags and rider handover

Return to Source records an additional return charge in pesewas. Staff may leave the charge blank
or zero, and exempt parcels require zero. A stable, searchable return tag identifies the return.
Both the original source and the receiving branch can print the same return label. The listed
charge is a return instruction. The return action creates no cashier payment and keeps the
original parcel tracking and transport balances.

The rider's delivery-change form shows the current fee, proposed surcharge and new total. The
server adds the surcharge to the current recorded fee and saves the proposed address and total for
branch approval. Pending changes continue to block handover. An older client's replacement-total
input remains supported.

On mobile, **Assigned Deliveries** loads the active queue independently of Delivery History
and dashboard analytics. If the queue request fails or takes more than 20 seconds, the screen
shows **Retry**. Existing stops stay visible during refresh and after a failed refresh. The
queue and handover use the current pending-change flag from each delivery. After an approval
or rejection, refresh the queue to see the updated address and fee and enable handover.

In **Confirm customer handover**, select the receiver, tap **Send receiver OTP**, and enter
the six digits from the receiver’s SMS. The dialog shows the remaining code validity and the
resend cooldown. Codes are valid for ten minutes from issue. After verification, the rider has
ten minutes to capture the signature and confirm handover. Reopening the dialog recovers the
active code or verification for the same rider and receiver. An incorrect code shows an inline
error. An expired code requires a new request. Successful handover consumes the verification.
Other riders, different receivers, and pending address or fee changes remain ineligible.

## Row action menus (2026-12-11)

Parcel tables show one main action per row as a button and put the rest in the ⋮ menu beside it
(see [DATATABLE.md](DATATABLE.md) for the shared rule). On **Returns to Source** the main action is
**Receive at Source** (Awaiting Arrival), **Deliver to Sender** or **Collect and Deliver**; **Review
Details**, **Open in Receiver Cashier** (Awaiting Handover with an amount due and
`CanCreateReceiverPayments`), **Manage Reconciliation** (`CanReadParcelReconciliation`) and
**Reprint Receipt** (completed cashier returns) are in the menu. Permissions and the actions
themselves are unchanged.

QA: on Returns to Source, open the ⋮ menu of an Awaiting Arrival row and confirm Review Details opens
the parcel dialog and Manage Reconciliation opens Reconciliation Cases filtered to the booking; sign
in without `CanReadParcelReconciliation` and confirm that entry is gone. On Storage Clearances,
confirm Approve or Execute is the button and Reject (red) and Return for Review are in the menu.

## Received, Not Delivered

**Operations → Received, Not Delivered** (`/parcels/received-not-delivered`, web and desktop;
permission `CanViewReportParcelsAging`) lists parcels received at the signed-in branch that are not
yet delivered, oldest received first. It answers "which parcels came in on these days and are
still not delivered in the system, and where is each one now?".

- **Statuses included:** Arrived at Destination, Customer Contacted, Awaiting Pickup, Home Delivery
  Requested, Address Collected, Dispatched, Rider Given Parcel To Customer (handed over by the
  rider, not yet finalised by the delivery cashier) and Returned by Rider. Delivered by Office,
  Delivered at Home, returned to sender/source, cancelled, aged-in-warehouse and disposed parcels
  are left out.
- **Columns:** Booking (booking and tracking), Customer (Receiver and Sender), Parcel, Received
  (date and days waiting) and **Current status**, with View details.
- **Filters:** **Received between** (shared date range picker; one day picks that day only),
  **Current status** (any one of the statuses above, or all), and search by booking, tracking,
  receiver name or phone. Reset clears all three.
- **Print list:** prints every parcel matching the filters and search, not only the page on screen,
  on A4 with the VIPEX letterhead: #, booking/tracking, parcel, receiver and phones, received
  date, days waiting, current status and an empty **Checked** column for the manager's tick. The
  heading shows the branch, the received range, the status filter and the count. A printout holds
  at most 2,000 parcels; beyond that the heading says "first parcels only" and the range should be
  narrowed. No matching parcels shows a notice instead of an empty page.
- The page reads only; it changes no status, payment or call outcome. Mobile has no equivalent
  screen.

QA:

1. With parcels received on different days, pick a range and confirm only parcels received inside
   it (inclusive of both days) are listed, oldest first, each with its current status.
2. Deliver one of them by office pickup and confirm it leaves the list on refresh; mark another
   Rider Given Parcel To Customer and confirm it stays with that status.
3. Choose **Awaiting Pickup** and confirm the list and the printout contain only that status.
4. With more than one page of results, **Print list** and confirm the printout has every matching
   parcel, the letterhead, the filter heading and continues across pages.
5. Sign in without `CanViewReportParcelsAging` and confirm the menu item is hidden and the URL is
   refused.
