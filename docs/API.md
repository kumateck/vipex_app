# API Documentation Index

[In-transit reports](api/REPORTING.md#in-transit-reports) covers GET
`/v1/reports/in-transit-in`, `/v1/reports/in-transit-out` and their `/options` routes.

[Shift sales and branch stock](api/REPORTING.md#shift-sales-and-branch-stock) documents
`GET /v1/reports/shift-sales`, `GET /v1/reports/branch-stock` and their `/options` routes.
Branch stock supports `byStatus=true` for totals by current status and optional `status`
for a single status.
Statistics and paged registers use the same period and branch filters.

[Delivery Performance](api/REPORTING.md#delivery-performance) provides branch, rider and delivery
cashier choices through `GET /v1/reports/delivery-performance/options`. The report accepts
`deliveryCashierUserId` alongside `riderUserId` and `branchId`.

Opt-in runtime concurrency caps can return HTTP 503 with `Retry-After: 2` before API processing.
Public self-service and staff workflow requests use separate budgets. See
[workload isolation](performance/07-workload-isolation.md) for affected route groups.

The [booking reference guide](BOOKING_REFERENCES.md) covers staged issuance, permanent reservations
and retry semantics. See the [identity and operations API](api/IDENTITY_AND_OPERATIONS.md#booking-references)
for the booking and location endpoints.

`GET /v1/auth/me/branch-options` returns `{ current, branches }` for the signed-in user.
`current` contains `branchId` and nullable `locationId`. Each branch has `id`, `name`,
`type`, and an array of available `locations` with `id` and `name`.
`POST /v1/auth/refresh` accepts `{ refreshToken, switchBranch: { branchId, locationId } }`
to change the branch for that sign-in. It returns the normal token pair and user response
with the new branch and location, and revokes the old token pair. Both actions check
`CanSwitchBranch`. A missing grant returns 403, an unavailable branch returns 404, and
a location outside the selected branch returns 400. Invalid or revoked sessions return 401.
Device approval requirements still apply to native clients. Normal refresh requests
preserve the chosen branch without repeating `switchBranch`.

Internal parcel responses expose handover note indicators. The scoped
`GET/PATCH /v1/shipments/parcels/:id/handover-note` endpoints return or update the note itself.
`GET /v1/shipments/parcels/receiver-cashier-queue` lists parcels requiring collection at the
authenticated cashier's branch, with optional search and pagination. Credit principal is excluded
from the collection balance. A separate outstanding storage fee can still place a credit parcel
in this queue.

Office collection accepts `ARRIVED_AT_DESTINATION`, `CUSTOMER_CONTACTED`, and `AWAITING_PICKUP`.
The Receiver Cashier queue and the shared parcel-list queries with `statuses=3,4,5` use those
statuses. `cashierCollectionRequired` separates parcels with balances from settled parcels and
excludes confirmed or pending-signature handovers. OTP, queue tickets, office confirmation,
receiver payment and batch handover use the same pickup statuses. Preparing a cashier signature
request sets `AWAITING_PICKUP` and saves the prior status for reversal. It leaves call history as
recorded. Ineligible or stale handovers return 409. At final confirmation, the usual branch, OTP,
balance and signature rules apply.

The parcel list, Shelf Picker and Parcel Assignment accept `senderPaid=true` for parcels with
no receiver principal due, including credit, and `senderPaid=false` for positive receiver balances,
including partial payments. The filter applies before pagination and counting.
[Identity and operations](api/IDENTITY_AND_OPERATIONS.md).
See [Parcel handover notes](PARCEL_HANDOVER_NOTES.md#api-and-rollout).

The company-wide booking-code correction API under `/v1/shipments/parcels/customer-corrections`
has separate relink and profile-edit grants, preview versions, atomic audit/OTP invalidation,
and a handover/delivery cutoff. Its lookup/save contracts and failure cases are documented in
[Parcel Customer Corrections](PARCEL_CUSTOMER_CORRECTIONS.md#api).

Base URL: `/v1`

Workplace chat uses `GET /communication/groups/invitees`, `GET /communication/groups/:id`
and `PATCH /communication/groups/:id` for scoped group membership and administration.
Direct-call recipients reserve the offer through `POST /communication/calls/:id/answer`
and pass the returned answer key in `X-Communication-Answer` when requesting a LiveKit token.
Conference calls start with `POST /communication/calls/conference` (`userIds` 1–12, `callType`; same scope
as group invitations); their threads appear only with `GET /communication/threads?include=conference`.
They decline with `POST /communication/calls/:id/decline` (direct offers only, while ringing; 403 for
the caller, 409 once it stopped ringing); call items carry `declinedAt` and `declinedByUserId`.
See [Workplace chat and calls](COMMUNICATION_SUITE_SPEC.md#vipex-v2-workplace-chat-and-calls)
for rollout and authorization rules.
Reports: `POST /communication/moderation/reports` (participants; `messageId`, `reason` spam|harassment|inappropriate|other,
optional `note` up to 500 characters and required for other; 400 for your own, deleted, call or system messages; 409 when you
already reported it). With `CanModerateCommunicationMessages`: `GET /communication/moderation/reports?scope=open|closed`,
`POST /communication/moderation/reports/:id/dismiss` and `POST /communication/moderation/reports/:id/remove-message`
(409 once reviewed). Thread list items carry `lastMessage` (`senderUserId`, `messageType`, `preview` up to 120 characters,
`deleted`, `createdAt`). See [Reports and moderation](COMMUNICATION_SUITE_SPEC.md#reports-and-moderation).
Message tools use `GET /communication/messages/flagged` (your pins or stars in a thread; in a group, every pinned message, since group pins are shared and any member can unpin for everyone; direct chats drop mention fields on create and edit),
`GET /communication/messages/read-state` (other members' read positions for read ticks) and
`POST /communication/messages/:id/forward` (copy into up to 10 of your conversations). See
[Message actions](COMMUNICATION_SUITE_SPEC.md#conversation-and-message-actions).
Meetings use `GET|POST /communication/meetings`, `GET|PATCH /communication/meetings/:id`,
`POST /communication/meetings/:id/cancel|end`, `GET /communication/meetings/:id/lobby`,
`POST /communication/meetings/:id/lobby/:requestId` (host only), `POST /communication/meetings/join/:code`
(signed in) and the unauthenticated `GET /communication/meetings/public/:code` and
`POST /communication/meetings/public/:code/join` (name, optional invite token or lobby key; 40 per minute per IP).
Join returns `joined` with a LiveKit token, or `waiting`, `declined`, `not_started`, `ended`,
`guests_not_allowed`, or `in_call` with `callId` (a group member opening a group call's guest link; open the call instead).
Create and update take `recurrence` (`none`, `daily`, `weekdays`, `weekly`, `monthly`; default `none`) and an optional
`recurrenceUntil`; a repeating meeting needs `startsAt` and an end date not before it (400). Meeting items carry
`recurrence` and `recurrenceUntil`. Guest links of group calls are left out of the meeting list.
Group call guest links use `GET|POST|DELETE /communication/calls/:id/guest-link` (members of the group; LiveKit calls
module): GET returns `{ meetingId, joinCode }` or null, POST creates or returns the open link (400 for direct or conference
calls and ended calls; 403 outside the group), DELETE stops it and returns null. Guests join through the public meeting
join route with no lobby. See [Meetings](COMMUNICATION_SUITE_SPEC.md#meetings) and [Calls](COMMUNICATION_SUITE_SPEC.md#calls).

Uploads: `POST /uploads/file` takes multipart form data (`modelType`, `modelId`, `fileName`, `file` up to 10 MB, same
allowed types) and returns the same upload record as `POST /uploads`, which keeps its base64 `dataUrl` JSON body for
older callers such as the mobile app.

Customer CRM can fetch a printable, all-dates debt snapshot through
`GET /customers/:id/credit/outstanding-statement`. See
[Outstanding Debt](CRM_SYSTEM.md#outstanding-debt) for balances and permission scope.

Parcel search and details return the current receiving office at the pickup location. The
receiving office setup, arrival and reassignment endpoints are documented under
[Identity and operations](api/IDENTITY_AND_OPERATIONS.md).

Staff parcel list and detail responses include the saved `callSender` boolean. Consignment items,
internal transfer items, linked discrepancies, OTP approval candidates, single receiver handovers,
and batch pickup and signature rows also carry the flag on the individual parcel. A discrepancy
without a linked parcel can return `null`. Older pending batch signature snapshots can omit it.
Web, desktop, Android and iOS show CS when the value is true. See
[Parcel operations](PARCEL_OPERATIONS.md#call-sender-badge).

`GET /shipments/parcels` accepts optional `parcelCode` for an exact, case-sensitive tracking
or booking code match before pagination. It takes 1–255 characters, trims surrounding
whitespace, and combines with the other filters. Mobile Waiting for Pickup uses it for
sticker scans with its existing company, destination, status and collection filters. Manual
`search` continues to match partial codes, names and stored phone numbers for both parties.

`GET /shipments/parcels` also accepts `undeliveredFirst=true`. It orders statuses other than
`DELIVERED_BY_OFFICE` (6), `RIDER_GIVEN_PARCEL_TO_CUSTOMER` (10) and `DELIVERED_AT_HOME` (11) before
those three delivered statuses, across
the complete matching set before pagination. Existing sort fields apply within each group;
parcel ID breaks ties. Super Search enables it on web/Desktop and mobile. Omitted/false preserves
the existing parcel-list order. It does not filter delivered records or change payment/state.

`GET /shipments/parcels` accepts optional `receivedFrom` and `receivedTo` (`YYYY-MM-DD`, Ghana
time/UTC). They keep parcels received at the branch from the start of `receivedFrom` to the end of
`receivedTo`; either may be sent alone. The received date is `received_at`, or the first receive
audit for parcels received before that column was filled. Parcels never received do not match.
A malformed or impossible date, or `receivedFrom` after `receivedTo`, returns 400. The list also
accepts sort field `receivedAt` (`asc` or `desc`). Received, Not Delivered uses both.

Mobile Waiting for Pickup uses `POST /payments/receiver-otp/request` and
`POST /payments/receiver-otp/verify` to verify the main receiver. It then sends
`POST /shipments/parcels/:id/confirm-office-pickup` with `confirmedBy`, `handoverTarget`,
`signatureImage`, `expectedMainReceiverId`, `expectedSecondReceiverId` (nullable), nullable
second receiver and card fields, and `receiverOtpVerificationToken`
when required. The signature must be a drawn data URL from the mobile pad, up to 250,000
characters. The server requires `CanCompleteOfficePickup` and the authenticated company and
destination branch. Success returns `{ id }` and saves delivery, signature, queue closure and
OTP consumption in one transaction. The expected receiver IDs detect stale details. Invalid
signature content or missing required OTP return 400. Missing or invalid request fields
return 422. Invalid or expired OTP returns 401, missing or out-of-scope parcels return 404,
and stale parcel, collector or queue state returns 409. Deploy the endpoint before the mobile build.
See [Mobile Office Pickup](MOBILE_OFFICE_PICKUP.md#api-and-permission-dependencies).

`POST /deliveries/dd/:parcelId/rider-given` (rider doorstep handover) requires `signatureImage`.
`receiverOtpVerificationToken` is optional in the schema. It is required only when the parcel
destination branch has `requirePickupOtp=true`. A missing token returns 400. Verification lasts
three hours from the time the code is verified. An expired or invalid token returns 409 and
requires a new code. When the setting is off, any token is ignored and no OTP is consumed. Rider list
rows include `requirePickupOtp` so clients can hide the OTP step. See
[Mobile frontline workflows](MOBILE_FRONTLINE_WORKFLOWS.md#rider-receiver-otp-follows-the-branch-pickup-otp-setting).

System Admin maintenance endpoints:

- `GET /maintenance/scripts`: all eleven supported booking-code operations, descriptors,
  allowed fields, operation-specific repair confirmation text and source references.
- `GET /maintenance/runs`: latest 20 company-scoped runs, status and results.
- `POST /maintenance/runs`: `{ operationId, params, mode: "preview" | "execute",
previewRunId?, confirmNoCashReceived?, confirmRepair? }`.
  IDs: `trace-credit-parcel`, `repair-credit-print-payment`, `scan-credit-conflicts`,
  `check-parcel-booking-search`, `inspect-cleared-delivery-fee`,
  `backfill-parcel-customer-names`, `restore-reversed-parcel-balance`,
  `fix-reversed-booking-to-be-paid`, `repair-parcel-financial-state`,
  `repair-parcel-receiving-workflow`, `recover-unpaid-receiver-handover`.
  Operations accept `{ bookingCode }`; conflicts may use `{}` for the company scan.
  Receiving workflow also accepts optional `pickupLocationId`: without it a missing pickup
  location can be filled only when exactly one receiving location exists at the destination.
  Existing locations are retained. A called Arrived parcel returns to Awaiting Pickup only with
  the latest status audit proving a pickup-to-arrived regression at/after the call. Deleted,
  confirmed, progressed or active home-delivery parcels are blocked. Caller/call history and
  receipt timestamps are preserved; no caller is assigned automatically.
  New adapters accept case-insensitive booking/tracking codes and reject ambiguous matches.
  Execute requires a successful same-admin/company preview from the last ten minutes and an
  unchanged plan. Credit-print repair and unpaid receiver handover recovery require
  `confirmNoCashReceived: true`; other repairs
  require `confirmRepair: true` for the specific confirmation returned in their descriptor.
  Blocked/already-correct previews return `readyToApply: false` and cannot be executed.

Every endpoint requires authentication and the **current active System Admin role**, checked in
the database. Other role permissions cannot grant access. Company and actor come from that user.
Unknown scripts/parameters are rejected; no commands, shell paths, SQL or database URLs are
accepted. Successful requests return a run with `id`, `operationId`, `params`, `mode`, `status`,
timestamps and `result: { summary, details, readyToApply }`. Failures are audited and returned as
400/409 (404 for a missing/foreign parcel); unauthenticated/non-admin access returns 401/403. Repairs and their success audits commit
atomically. See [System Maintenance Scripts](SYSTEM_MAINTENANCE.md).

`POST /self-service/sessions` issues a branch-bound, single-use 15-minute token persisted in
PostgreSQL (migration `0087`). All subsequent public self-service calls require
`x-self-service-session`; the server remains the expiry authority. Missing, expired, used, or
wrong-branch tokens return 410 with `SELF_SERVICE_SESSION_EXPIRED` (draft POST retries with a
saved matching receipt return the original success). The web client offers
**Start new booking** for expired sessions. Successful bookings offer **New booking** up to 10
total per QR scan, then require the QR entry again. It does not expire tokens
using the customer's device clock. See [Session lifetime and recovery](SELF_SERVICE_BOOKING.md#session-lifetime-and-recovery)
for deployment order, rate limits, storage failures, and older-client behavior.

Parcel creation and self-service completion accept optional nullable `chargeAgentUserId`.
Current staff clients require the selection next to the parcel charge; older clients may omit it.
`GET /v1/shipments/bookings/charge-agent-options` and
`GET /v1/self-service/charge-agent-options` list active source-branch agents under their respective
booking-create and self-service-complete permissions. See
[Identity and parcel operations](api/IDENTITY_AND_OPERATIONS.md) and
[Parcel Operations](PARCEL_OPERATIONS.md#agent-who-charged-the-parcel) for scope, rejection rules,
and production rollout of migration `0080`.

Last audited at the mounted route-group level: 2026-10-08.

Sticker printing now verifies saved payment state through
`GET /v1/shipments/parcels/sticker-payment`. Only verified PAID, TO BE PAID with a receiver balance,
or ledger-approved CREDIT can print. Initial bookings and reprints use this endpoint; the first
web/desktop print after successful cashier collection/confirmation uses that completed transaction
without a second GET. Unknown/unpaid states and verification outages block stickers requiring
the lookup, while an otherwise valid receipt can still print.
The verifier also recognises payments/credit already saved for older confirmed parcels; corrected
query correlation avoids falsely reading those records as zero. No financial backfill is required.
See [Identity and parcel operations](api/IDENTITY_AND_OPERATIONS.md#sticker-payment-verification)
and [Parcel Printing](PARCEL_PRINTING.md#verified-sticker-payment-status) for access, failure behavior,
web/desktop/mobile coverage and rollout order.

The API reference is split by domain:

- [Identity and parcel operations](api/IDENTITY_AND_OPERATIONS.md)
- [Enterprise modules](api/ENTERPRISE_MODULES.md)
- [Platform, communication, and intelligence](api/PLATFORM_AND_INTELLIGENCE.md)
- [Reporting](api/REPORTING.md)

Public parcel tracking is documented in [Public parcel tracking API](PUBLIC_PARCEL_TRACKING_API.md).

Rider returns use `POST /v1/deliveries/dd/:parcelId/returned`; dispatch staff list and
reprocess them through `GET /v1/deliveries/dd/returned` and
`POST /v1/deliveries/dd/:parcelId/returned-to-pickup` and
`POST /v1/deliveries/dd/:parcelId/redispatch-return`, or assign several at once through
`POST /v1/deliveries/dd/returned/redispatch-bulk`.
`POST /v1/deliveries/dd/:parcelId/return-to-pickup` is the shared staff action for Address
Collection, Home Delivery Dispatch, Delivery Cashier and Rider Returns. It takes no body and
returns `{ id }`. Scope comes from the authenticated company/destination branch; only active
non-rider branch staff can execute it. The current parcel stage requires
`CanMarkDoorstepCalled` (Home Delivery Requested), `CanDispatchForDelivery` (Address Collected
or completed rider return), or `CanCompleteDoorstepDelivery` (Rider Given Parcel to Customer).
Success atomically sets Awaiting Pickup, nullifies the configured delivery fee, clears the
active handover/declared collection fields and records their previous values in audit history.
Principal, to-be-paid amount and recorded payments are unchanged; Receiver Cashier collects
outstanding principal at office pickup. No payment is created, voided or refunded. Missing,
deleted or foreign parcels return 404; missing authentication/permission or rider/inactive
actors return 401/403. Invalid or finalized states and incomplete rider returns return 409;
repeated calls after success return 409. The existing `returned-to-pickup` endpoint delegates
to the same implementation but only accepts completed rider returns. Web/desktop provide
this action; mobile rider returns retain their existing flow.

Returning **by the rider** and redispatching preserve the configured delivery fee.
Staff moving a parcel to office pickup nullify that fee, retaining its old value in audit history. Rider responses expose
`deliveryFeePsw`, and parcel details expose `delivery.chargePsw` for delivery cashier completion;
existing non-voided delivery fee payments reduce the outstanding balance. Historically erased
fees are manually restored through the shared Edit Delivery Fee dialog and are not automatically
backfilled. `GET/PATCH /v1/deliveries/dd/:parcelId/fee` reads/updates the configured fee using
authenticated branch scope, optimistic concurrency and a required reason; it does not collect
payment or change parcel status.
See [Identity and parcel operations](api/IDENTITY_AND_OPERATIONS.md) for scope and failure rules.

Native device registration is documented in [Native device registration](DEVICE_REGISTRATION.md).
`POST /v1/auth/devices/register` verifies staff credentials and returns a pending device ID and
one-time secret. `GET /v1/auth/devices/status` accepts device credential headers.
`GET /v1/auth/devices/access` requires a bearer token and returns whether the company's
`device_verification` module is enabled after checking native access. Users with
`CanApproveRegisteredDevices` (or, as a temporary fallback, head-office users with
`CanUpdateUsers`) use `GET /v1/auth/devices/` and `POST /v1/auth/devices/:id/review` to approve,
revoke, block, unblock, or permanently deny; others receive 403.
Native login/refresh and bound authenticated requests require the matching approved credential
only while that company module is enabled; otherwise native sign-in proceeds without registration.
Desktop clients retry `GET /v1/auth/devices/access` after refreshing an expired access token.
When the policy check or its refresh is temporarily unavailable, Desktop hides protected content,
keeps open work and the saved session, and retries automatically. A confirmed invalid refresh
session or denied device clears the local login. Desktop and ordinary web API requests share the
same refresh operation.

`GET /v1/reports/parcel-analytics` and `/v1/reports/parcel-analytics/details` provide live
global, branch, and status parcel KPIs plus paginated drill-down. Both require
`CanViewReportParcelsStatusSummary` and authenticated company/branch scope. Required
filters are `from`, `to` (inclusive booking dates, maximum 366 days), and
`basis=source|destination`. See [Parcel Analytics](PARCEL_ANALYTICS.md) for calculations,
responses, validation, clients, and limitations.

`GET /v1/reports/personal-analytics?from=YYYY-MM-DD&to=YYYY-MM-DD` returns the signed-in
user's own recorded work for inclusive days `from`–`to` (maximum 366 days; UTC day bounds as
parcel analytics). It requires `CanViewPersonalAnalytics`. The request takes no user, company or
branch id: the server always uses the authenticated user (`sub`) and their company, across all
of that company's branches. Missing user or company context returns 403; a bad or reversed
range returns 400. Response (`PersonalAnalyticsReport`, `src/shared/reporting/personal-analytics.ts`):
`parcels` (booked = `parcels.created_by`, received = `received_by`/`received_at`, handed over =
`confirmed_by`/`confirmed_at`; deleted parcels excluded), `takings` (payments where the user is
`cashier_user_id`, by `received_at`, voided excluded: count, gross, net, tax and per method),
`shifts` (cashier sessions assigned to the user by actual or scheduled start, cancelled excluded,
and how many completed), `deliveries` (as rider: assigned, completed and returned by their own
timestamps) and `calls` (calls the user started, how many of those were answered, and calls the
user answered). Work with no acting-user column (for example call outcomes for the person called)
is not reported. Used by the Personal module on `/analytics`.

`GET /v1/reports/catalog/<key>` serves the 62 catalog reports (HR, attendance, leave, payroll,
parcels, consignments, inventory, customers, cashier, cash, expenses and branch). Each key needs
its own `CanViewReport…` permission and, where set, the `hr`, `payroll` or `accounting` module.
Query: optional `branchId` (head office only; other users are locked to their branch),
`departmentId`, `employeeId`, `customerId`, `payrollCycleId`, and `from`/`to` (required for dated
reports, inclusive, 1–366 days). `parcels-home-delivery-fees` also takes `deliveryStatus`
(`completed` or `awaiting-cashier`) and `feeCharge` (`with-fee` or `no-fee`); omit either for all. Missing required parameters or a bad range → 400; 20 s statement
timeout. Response `{ generatedAt, truncated, rowLimit: 5000, rows }`. See
[Report Catalog](REPORT_CATALOG.md) for every key, its parameters and its row fields.

`GET /v1/reports/daily-parcel-audit?date=YYYY-MM-DD` provides the current payment and delivery
state for parcels created on that Ghana calendar date. Head office may add `branchId`; other users
are scoped to their own branch. It requires `CanViewReportParcelsDailyAudit`. See
[Reporting](api/REPORTING.md) for response and failure behavior.

`GET /v1/reports/audit/{user,module,entity,suspicious,deleted,roles}` returns
company-scoped audit events with server-side filters and pagination. Each endpoint
requires `CanListAuditLogs` and its report-specific grant. See the
[audit report API contract](api/REPORTING.md#audit-trail-reports).

`GET /v1/reports/audit/evidence/*` provides trial balance, journal lines, cash
confirmations, bank settlements, and parcel payments with date and branch scope,
control totals, and CSV sampling. Both financial and operational registers retain internal
keys in JSON and use names and business references in CSV. Audit log rows include a nullable
`entityLabel`. Customer credit aging detail (`GET /v1/reports/customer-credit-aging-detail`)
includes a nullable `referenceLabel` for the associated booking or business reference. See [External audit evidence](api/REPORTING.md#external-audit-evidence).

`GET /v1/reports/audit/operations/*` provides parcel lifecycle, consignment
receiving, internal transfer acknowledgement, discrepancy, and reconciliation
case registers with filterable JSON control totals and CSV downloads.
See [Operational audit reports](api/REPORTING.md#operational-audit-reports).

`GET /v1/reports/customer-performance` ranks customers by collected parcel payments for inclusive
Ghana payment dates and supports sender, receiver, and payment-branch filters. It and its
`/branches` endpoint require `CanViewReportCustomersTop`. See [Top Customers](api/REPORTING.md#top-customers).

Customer Insights also provides `GET /v1/reports/inactive-customers` with a branch and inactivity
window filter, plus `GET /v1/reports/customer-overdue` with aging and customer filters. See
[Inactive Customers](api/REPORTING.md#inactive-customers) and
[Customer Overdue Balances](api/REPORTING.md#customer-overdue-balances).

`GET /v1/self-service/drafts/expired` (`CanReadSelfServiceBookings`) lists the officer's branch
drafts that expired in the last 7 days, newest first, up to 200. `POST /v1/self-service/drafts/:id/reopen`
(`CanCompleteSelfServiceBookings`) moves an expired draft into the caller's claim with an expiry at
least 2 hours away; 409 if it is no longer expired at that branch. Claiming
(`POST /v1/self-service/drafts/:id/claim`) now extends the draft's expiry to at least 2 hours from
the claim. Expired drafts are kept (status 4) for 7 days instead of being deleted. See
[Self-Service Booking](SELF_SERVICE_BOOKING.md#draft-states).

`POST /v1/self-service/drafts/:id/complete` accepts optional boolean `callSender`. The completed
parcel uses that explicit officer choice; if omitted, it keeps the stored draft value. The
existing completion permission, branch ownership, state, and charge validation still apply. Web
and mobile officer clients expose this checkbox. The public `POST /v1/self-service/drafts` endpoint
no longer sets CS: an optional `callSender` field is still accepted for stale clients but ignored,
and the draft is stored with `callSender = false`. See
[Self-Service Booking](SELF_SERVICE_BOOKING.md).

Parcel list/search responses include `senderPaidPrincipalPsw` and `receiverPaidPrincipalPsw`,
non-voided principal totals by payer in pesewas. Both are zero when that payer has no principal
payment. Super Search uses these fields only for delivered-parcel payer badges; see
[Parcel operations](PARCEL_OPERATIONS.md). Delivery fees, storage, and voided payments are excluded.

`GET /v1/shipments/parcels` retains its case-insensitive search, company/branch filters and
pagination response. With `search`, the total stops counting at `max(1000, offset + limit)`
matches; when more exist, `meta.totalRecords` is that bound and `meta.totalRecordsIsLowerBound`
is `true` (omitted otherwise). `totalPages` and `hasNextPage` follow the bound, so clients show
"1,000+" and keep paging. Search reads only the parcel row and returns the same matches as the
former customer-joined search; see
[Parcel search performance](PARCEL_OPERATIONS.md#parcel-search-performance). To prevent PostgreSQL parallel-query shared-memory failures from producing
500 responses, app connections send `max_parallel_workers_per_gather: '0'` as a **string**;
the driver silently omits numeric `0`. Deploy/restart the backend to replace existing connections.
No migration, permission change or parcel repair is required. The read-only booking-search
diagnostic reports and verifies the effective session settings; see
[Parcel search performance](PARCEL_OPERATIONS.md#parcel-search-performance) for failure cases and QA.

Parcel list/search responses include `riderUserId` and `riderName` from the parcel's delivery
record (both `null` when there is none or no rider is assigned). `GET
/v1/shipments/parcels/:id/details` includes `delivery.riderName` alongside `delivery.riderUserId`.
Super Search uses these for its home-delivery rider line; see [Parcel operations](PARCEL_OPERATIONS.md).

`GET /v1/shipments/parcels/:id/details` also returns `summary` (the parcel as list/search rows show
it, or `null`), `userNames` (user ID to full name for every person referenced), and the delivery's
`riderAssignedAt`, `riderCompletedAt` and `returnedAt`. `GET /v1/shipments/parcels/:id/history`
returns `{ events }`, oldest first, each `{ id, occurredAt, category, title, description,
actorName, branchName }`. Both require `CanReadParcels` and return 404 for a parcel outside the
caller's company. Details were not company-checked before October 2026. See
[Parcel details and history](PARCEL_DETAILS.md). Details also return `openStorageClearance`
(`{ id, status }` or `null`): the parcel's storage clearance request that is still Pending
Approval, Approved for Finance, or Returned for Review. While it is set and storage is
outstanding, receiver payment collection, signature-handover preparation and signed-handover
confirmation return HTTP 409 for any storage collection (see
[Parcel operations](PARCEL_OPERATIONS.md#storage-fee-clearance-reconciliation)).

`GET /v1/shipments/parcels/:id/receipt-reprint-tax` returns the summed, non-voided sender
principal payment and recorded tax amounts for a receipt reprint, or `null` when no such payment
exists on a non-credit parcel. A credit parcel without active non-credit sender principal payments
returns the same numeric tax fields at zero plus `settlementMode: "CREDIT"`. Voided and credit-method
payment rows are excluded. Web/desktop reprints always request fresh data, even when their page
snapshot shows zero paid; lookup failures cancel the reprint. The client renders the credit response
as an acknowledgement and never interprets a zero receiver balance as proof of payment.
It requires authentication plus one of `CanReadConsignments`, `CanReadParcelOutgoing`, or
`CanReadParcels`. The parcel must belong to the user's company; users without broad parcel read
permission must be at head office or the parcel's source branch. Missing or out-of-scope
parcels return 404. The endpoint is read-only and is used by web and desktop reprint actions, not
by mobile or the original payment print flow. See [Parcel printing](PARCEL_PRINTING.md) for the
failure and QA behavior.

`GET /v1/shipments/parcels/:id/receiver-receipt-reprint` requires authentication and
`CanCreateReceiverPayments`. It is restricted to non-deleted parcels in the authenticated company
and destination branch, with status `DELIVERED_BY_OFFICE` and a saved confirmation timestamp.
It returns non-voided receiver principal and storage gross totals (`receiverPrincipalPsw`,
`storageChargePsw`, `grossAmountPsw`), sender principal paid (`senderPaidPsw`), recorded
`vatPsw`/`getfundPsw`/`nhilPsw`/`covidPsw`/`taxTotalPsw`, `taxComponentKeys`, `issuedAt`, and
`receivedByName`. Monetary values are pesewas. Storage is recognized by the `OTHER` component
and `STORAGE_CHARGE` note prefix. Delivery fees and unrelated charges are excluded. Missing,
deleted, or out-of-scope parcels return 404; ineligible state/date or unavailable receiver payment
returns 400. Unauthenticated/unauthorized callers receive 401/403. This read-only endpoint serves
web and desktop receipt duplicates, with no mobile UI. See [Parcel printing](PARCEL_PRINTING.md)
for the existing original-storage-tax mismatch and QA scenarios.

Parcel list/search responses include the ageing snapshot fields `storageChargePsw`,
`storageChargeDays`, `storageChargeStartAt`, `isParcelAgeingEligible`, and `isParcelAged` when
the row is eligible for storage accrual, including aged-warehouse parcels. Since 26 Nov 2026
`storageChargePsw` is the storage still owed in pesewas: the accrual minus non-voided storage
payments and executed clearances (waivers). The gross accrual is returned as `storageAccruedPsw`.
Web and mobile search results show the storage-fee indicator from `storageChargePsw`, so it
disappears once a clearance is executed or storage is paid. Screens labelled "Accrued" (Receiver
Cashier, Uncollected, clearance parcel search) show `storageAccruedPsw`. Collection still uses the
server-side cashier eligibility and settlement rules.

Storage fee clearance reconciliation uses the parcel prefix `/v1/shipments/parcels`:

| Method and suffix                                | Behavior / permission                                                                                                                                   |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /storage-clearances`                        | Paginated requests, search and status filters; accepts read, request, approve, or execute clearance permission.                                         |
| `GET /storage-clearances/:id`                    | Current unpaid/total accrued days, rate, outstanding/paid/waived amount, remaining days, request and audit history; same read permissions.              |
| `GET /storage-clearances/parcel-search`          | Scoped parcel search with `search` (2–255 characters), `page`, `pageSize` (1–100); requires request permission.                                         |
| `GET /storage-clearances/parcels/:id`            | Current unpaid accrual for creating a request; requires request permission.                                                                             |
| `POST /storage-clearances`                       | Creates Pending Approval with `parcelId`, `requestedDays` or `clearAll`, `reason`, optional `evidenceUrl`; requires `CanRequestParcelStorageClearance`. |
| `POST /storage-clearances/:id/resubmit`          | Original requester revises a returned request; refreshes snapshot, clears approval, returns to Pending Approval; requires request permission.           |
| `POST /storage-clearances/:id/approve`           | Pending → Approved for Finance; optional `note`; requires `CanApproveParcelStorageClearance`.                                                           |
| `POST /storage-clearances/:id/reject`            | Required `note`; pending stage requires approve permission, approved stage requires execute permission. Closes request; restart requires a new request. |
| `POST /storage-clearances/:id/return-for-review` | Approved → Returned for Review, required `note`; requires execute permission.                                                                           |
| `POST /storage-clearances/:id/execute`           | Finance final step, optional `note`; requires `CanExecuteParcelStorageClearance`. Returns `id`, `executedDays`, `executedAmountPsw`.                    |

The authenticated company and branch determine scope; supplied list company/branch IDs cannot
widen access. Agency scope includes source or destination parcels; head office is company-wide.
Wrong company/branch, deleted parcels or unknown records return 404; missing authentication or
permissions returns 401/403. The requester cannot approve or execute their own request (409).
Creation/resubmission needs unpaid accrual and a positive whole day count (1–2147483647),
reason (3–1000 characters), and optional evidence reference (up to 2000 characters). Invalid
input returns 400/422; absent accrual, an existing open request or an invalid transition returns 409. Days above current unpaid accrual are accepted for review. Clear All snapshots exact unpaid
balance after existing payments/clearances; its days are outstanding / rate, rounded up.

Approval checks for remaining accrual. Execution checks current unpaid balance/rate: no accrual,
changed Clear All days or amount, changed rate, or requested amount above balance returns 409
with no financial changes. Finance can return it for review; resubmission requires approval again.
Execution commits waiver, accounting posting (when enabled), status and audit atomically under
row locks; repeats/concurrent calls create one waiver. Missing active accounting accounts or
posting/audit errors roll back the transaction. No clearance action collects a payment or changes
parcel delivery status. The former `POST /:id/storage-waivers` route is no longer mounted (404).
See [Parcel operations](PARCEL_OPERATIONS.md#storage-fee-clearance-reconciliation) for migration,
client differences and QA scenarios.

Shelf picker operations are available under `/v1/shipments/parcels`:

- `GET /shelf-picker` requires `CanReadShelfPickerUpdate` and returns paginated office pickup
  parcels for the authenticated company and destination branch. Eligible statuses are Arrived at
  Destination, Customer Contacted, and Awaiting Pickup, regardless of call history. The response includes
  `usePickupQueue` and each row’s `pickupQueueNumber` and `pickupQueueCode` from today’s active ticket, or `null`.
  With queues enabled and no search term, the list includes only parcels with active tickets.
  Searches can also find parcels without one. An unavailable branch returns an empty list
  with `usePickupQueue: false`.
- `GET /shelf-picker-reassignments` requires `CanUpdateParcelShelfPicker`; accepts `search`,
  `page`, and `pageSize` (1–100). Returns the standard paginated parcel response, limited to
  assigned, undeleted office pickup parcels at the actor's company and destination branch.
  `pickerStaffId`/`pickerStaffName` resolve the parcel's picker or latest active ticket picker.
  Historical tickets do not duplicate rows or supply an assignment by themselves.
- `GET /shelf-picker-staff` accepts `CanReadShelfPickerUpdate` or `CanUpdateParcelShelfPicker`.
  Returns active staff at the authenticated company/branch, limited to the actor's location
  when present. Without a location it returns active branch staff, rather than an empty list.
- `POST /:id/update-shelf-picker` requires `CanUpdateParcelShelfPicker`. Body: `userId`
  (replacement staff ID), optional `expectedPickerStaffId` (current picker ID or null).
  Returns `{ success: true, parcelId, pickerStaffId, changed }`. Both initial assignment and
  reassignment use this endpoint. Supplied company/branch IDs cannot widen scope.

Missing authentication/permission returns 401/403. Wrong company/branch, unknown or deleted
parcels return 404; inactive, foreign-branch or wrong-location staff returns 400. A parcel that
is ineligible for office pickup or is already confirmed, an inconsistent ticket scope, or a changed
expected picker returns 409 with no changes. Parcel, active tickets and audit are committed
atomically under locks; an audit/database failure rolls back all changes. Ended tickets, queue
codes/numbers, payments and delivery status are unchanged. Repeating the current assignment
returns `changed: false` without another audit event. Optional expected picker preserves existing
client compatibility; the dedicated web/desktop page always sends it. Mobile has no reassignment
page. See [Shelf pickup reassignment](PARCEL_OPERATIONS.md#shelf-pickup-reassignment) for QA.

## Current Mounted Roots

`auth`, `users`, `branches`, `locations`, `warehouses`, `customers`, `cards`, `uploads`, `cashiers`, `shipments`, `payments`, `deliveries`, `pickup-queues`, `accounting`, `inventory`, `shifts`, `company-modules`, `module-workspace`, `procurement`, `fleet-transport`, `customer-wallet-credit`, `reconciliation`, `notification-hub`, `whatsapp`, `digital-receipts`, `momo`, `self-service`, `desktop-updates`, `mobile-updates`, `communication`, `customer-service`, `help-assistant`, `executive-insights`, `fleet-anomaly-brief`, `operations-exceptions-brief`, `management-daily-brief`, `ai-chat`, `it-support`, `reports`, `audit`, `hr`, `payroll`, `rbac`, and `geolocation`.

Parcel delivery, pickup, rider handover, and home-delivery dispatch endpoints return HTTP 409
when the parcel (or the linked parcel in a duplicate-entry case) has a requested or approved
parcel reconciliation case. The response message is “Parcel has an open reconciliation case;
resolve it before delivery”. Combined payment and handover endpoints reject before recording
payment. Executed and rejected cases do not block delivery.

`POST /v1/shipments/parcels/:id/return-to-source` requires `CanUpdateParcels` and a
`reason` of 5–500 characters. It uses the authenticated user's company and destination
branch. Success returns the parcel ID and `RETURN_TO_SOURCE` status. It returns 404
when the parcel is outside that branch, 409 when the parcel is not eligible or has an
open reconciliation case, and 400 for an invalid reason. Delivery attempts after return
receive HTTP 409. Web and desktop expose the action in All Parcels Super Search. Mobile exposes
the action in parcel details from Super Search.

The legacy `GET /v1/shipments/parcels/return-to-source` list remains available to clients
with `CanReadParcels`. It searches original source-branch parcels in `RETURN_TO_SOURCE`
status and returns an empty page without a company or branch assignment.

Web and desktop use `GET /v1/shipments/parcels/sender-returns?view=...&page=...&search=...`.
Views are `incoming`, `received`, `pickup`, `cashier`, `cashier-history`, and `history`. The list is paginated and
searches by return tag, booking, tracking, sender name or telephone. Every view uses the
company and original source branch from the session. See the
[route grants](ROUTE_PERMISSION_MATRIX.md#sender-return-workflow).

`POST /v1/shipments/parcels/:id/receive-at-source` takes `returnTag` and optional integer
`additionalReturnChargePsw` (pesewas). A positive amount requires `CanUpdateParcels` in addition
to the receiving grants, or the request returns 403. An omitted or zero amount preserves the
saved fee. A positive amount adds to the existing fee in the same transaction as source arrival.
An incorrect tag, a positive amount for an exempt parcel, or a resulting fee above 9,999,999,999
pesewas returns 400. A repeated receipt returns `alreadyReceived: true` without changing the fee.
The return list includes `isReturnChargeExempt` for the source-arrival form.

`POST /v1/shipments/parcels/:id/deliver-to-sender` takes `senderId`, `signatureImage`,
`senderIdentityVerified: true`, `view` (`pickup` or `cashier`), `principalPsw` and
`returnFeePsw`. Both amounts are integer pesewas and must match current balances. A valid
confirmation records any cash, evidence and status `RETURNED_TO_SENDER` (label
**Delivered to Sender**) in one transaction. A repeat returns `alreadyDelivered: true`
without another collection. A parcel outside the company/source branch returns 404.
Missing arrival, changed balances, wrong queue, changed sender, and open reconciliation
return 409. Invalid signatures return 400, while missing permissions or cashier sessions
return 403.

`GET /v1/shipments/parcels/:id/sender-return-receipt` requires
`CanCreateReceiverPayments` at the original source branch. It returns the saved principal and
return-charge amounts in pesewas with the cashier, payer, booking and return references. The
`cashier-history` view lists completed cash handovers for reprints. Unpaid or out-of-scope
returns yield 404. A voided payment yields 409.

`GET /v1/shipments/parcels/reconciliation-cases` with a branch filter includes cases whose
parcel source or destination is that branch. Requested cases may be approved, then executed,
after destination arrival as long as the parcel has not been delivered to the customer.

`GET /v1/shipments/parcels/reconciliation-cases/eligible-sessions/:parcelId` requires
`CanRequestParcelReconciliation` and returns the parcel creator's cashier sessions at the
parcel's source branch that either are the parcel's recorded cashier session or were open
(actual start/end, falling back to scheduled) when the parcel was created. A parcel from
another company returns 404; a parcel with no creator returns an empty list. Before the
2026-10-29 fix, this endpoint (and creating a case, which reuses the same query) returned
HTTP 500 for every parcel with a recorded creator because the creation time was bound as a raw `Date`. Web and
desktop use it in the reconciliation request dialog; mobile does not.

`POST /v1/shipments/parcels/reconciliation-cases/:id/reverse` (added 2026-12-17) requires
`CanReverseParcelReconciliation` and undoes an Executed case in one transaction. Body:
`reason` (3–1000 characters, required), `restorePayments` (boolean, required: un-void the
payments the case voided), and `restoreStatus` (optional parcel status, used only for cases
executed before 2026-12-17 that did not record the parcel's earlier status). It returns
`{ id, restoredParcelIds, restoredPayments, relinkedConsignments, restoredAmounts }`; the case
becomes status 4 (Reversed, shown as Undone) with `metadata.reversal`. Errors: 404 for a case
or parcel outside the caller's company; 400 for a case that is not Executed or already undone,
a short reason, or a legacy case without a valid `restoreStatus`; 409 when the parcel changed
after execution, another active parcel uses its tracking code, or an amount-corrected parcel
was changed or paid since; 403 without the permission. See
[Undoing an executed case](PARCEL_OPERATIONS.md#undoing-an-executed-case).

Raw SQL rule: when a raw `sql` expression (not a plain column) is compared with a `Date`, bind
the value as a string (`date.toISOString()`) or with `sql.param(date, timestampColumn)`. The
Drizzle postgres-js driver disables postgres' own Date serializer, so a raw `Date` fails with
“The "string" argument must be of type string … Received an instance of Date”. The daily
parcel audit, customer credit aging detail, and fleet dispatch ops performance queries were
fixed for the same reason on 2026-10-29.

Parcel creation stores the sender, receiver, and optional second receiver names on the parcel
alongside their linked customer IDs. Existing parcel list/detail, consignment, delivery, and
report responses return these stored names. A later customer profile rename leaves older
parcel names unchanged. Changing a parcel's receiver ID through an authorized parcel action
captures the replacement customer's current name. Contact fields remain linked to the customer
record for ordinary bookings. Future customer merges capture ordered contact numbers on new parcels.
Migration `0073` adds the name columns and capture trigger without rewriting existing
parcels. Run `bun run scripts/backfill-parcel-customer-names.ts --apply` before deploying a
server build that reads these columns. It commits batches of 500 and is safe to rerun; run it
without `--apply` to check for remaining rows. Names already lost before backfill cannot be
recovered from current customer records. The capture trigger rejects a missing, blank, or
cross-company customer name on a new parcel or receiver change.
Parcel list search matches the stored sender, main receiver, and second receiver names with
case-insensitive partial matching; both total count and page rows use the same filter. It also
matches sender, main receiver and second receiver primary/secondary phones (second receiver phones
added 27 Nov 2026), so Receiver Cashier and Waiting for Pickup find a parcel by the collector who
is present.
For a legacy parcel whose name snapshot is null or blank, parcel list, detail, rider delivery,
pickup queue, consignment receiving, discrepancy, and report responses temporarily display
the linked customer's current name, and list search matches that name.
Once a snapshot is populated, it takes precedence over later customer profile changes.

`POST /v1/shipments/parcels/:id/edit-information` atomically saves optional `parcelDetails`,
`parcelContent`, and `receiver: { id, fullname?, telephone? }`. The receiver ID must still
match the parcel; a supplied name updates both the customer and this parcel's main-receiver
snapshot, without modifying other recorded parcel names. A phone-only patch does not rename
either record. Omitted fields are preserved; telephone `null` clears the primary phone.
Success returns `{ id }`. Authentication and one of `CanUpdateParcels`, `CanReadParcelIncoming`,
`CanCompleteOfficePickup`, `CanCreateReceiverPayments`, `CanReadParcelScan`, or
`CanReadShelfPickerUpdate` are required; any `receiver` payload also requires
`CanUpdateCustomers`. Company/branch scope comes from the session; destination-branch edits
use their workflow grant, and source-branch edits require `CanUpdateParcels`. Missing context
or invalid names/phones/details return 400/422, missing authentication/permission 401/403,
out-of-scope/deleted parcels or inactive/missing receiver customers 404, and a stale receiver
ID, duplicate phone, or a database trigger that cannot persist the correction 409. Failure rolls back parcel, customer, and audit writes. Names must
trim to 1–255 characters; non-null telephones must be exactly ten digits and distinct from
the secondary phone and other active customers' primary/secondary phones. Migration `0081`
must be applied before deploying this endpoint. Standard/CRM customer PATCH behavior remains
profile-only. See [Parcel Operations](PARCEL_OPERATIONS.md#correcting-a-receiver-from-a-parcel).

Parcel Assignment and Call Outcome queues are scoped to the authenticated company and destination
branch, narrowed to the user's assigned pickup location when present. A branch user without a
location can access all locations in that branch. `/v1/shipments/parcels/assignment-staff` follows
the same hierarchy for active officers. `/call-center`, `/call-center/assigned`, and general parcel
searches with `assignedToCurrentUser=true` enforce this scope on the server; assigned searches
override supplied company, destination, and location filters. Call Outcome retains its current-user
assignment requirement. Single/bulk assignment validates both parcel and target officer scope;
bulk assignment accepts 1–200 unique IDs and is atomic. Out-of-scope parcels return 404, invalid
officers 400, missing queue context 403, and invalid request schemas 422. See
[Parcel Operations](PARCEL_OPERATIONS.md#parcel-assignment-and-call-outcome-location-scope) for
client behavior and QA scenarios.

### Call-center contact and notifications

`POST /v1/shipments/parcels/:id/call-center/contact` requires `callResult`
(`missed`, `unavailable`, or `picked`) and an applicable next action. Unanswered calls
require `arrivalAction: 'send_sms' | 'follow_up'`. Picked-up calls require a trimmed
1–1,000 character `responseNote` and `outcome: 'pickup' | 'delivery' | 'follow_up'`.
After address collection or dispatch, an answered call must choose `follow_up` or
`keep_current`. Unanswered calls at those stages accept only the `follow_up` action.
`secondReceiverId` is accepted with pickup. Pass `expectedAttemptId` when the parcel
has an open attempt. The main-receiver change endpoint also requires a picked-up call
with a response and preference.

The result contains `{ id, status, calledAt, attempt, notification }`.
`attempt` has `id`, `result`, `note`, `outcome`, `arrivalAction`, channel choices, `attemptedAt`, and `actorUserId`.
Unanswered attempts and answered follow-ups retain the parcel status and return a null
`calledAt`. Pickup or delivery closes the call and changes status. `keep_current`
closes an answered call without changing the progressed delivery status.

`GET /v1/shipments/parcels/call-center/assigned` includes `callCenterAttempt` and supports
`contact=uncontacted|contacted`, `includeSavedOutcomes=true`, `paymentType`, and an optional numeric
`status` in addition to search and pagination. `contact=uncontacted` returns parcels with no saved
call result; `contact=contacted` returns parcels with any saved result, open or closed. When `contact`
is sent, `includeSavedOutcomes` is ignored. Other `contact` values return 400. `status` narrows the queue to one callable parcel status before pagination.
Unsupported numeric statuses return 400 and malformed values return 422.
Reading and recording require `CanReadCallCenterParcelStatus` and the assigned caller’s
company, destination branch, and location when assigned. Invalid input returns 400 or 422.
Missing or out-of-scope parcels return 404. A stale attempt, closed call, or pending receiver
handover returns 409. Assigned call lists exclude parcels with a pending receiver handover.
The former doorstep mark-called action returns 410 after authorization.
The exact older status-plus-second-receiver PATCH returns 410 for authorized parcel editors.

`GET /v1/shipments/parcels/call-center/address-collection` lists the pending queue by default.
Web and desktop use `view=collected` to list saved addresses newest-first and `collectedDate=YYYY-MM-DD`
to filter to an Accra calendar day before pagination. Search can be combined with either view.
The server requires `CanMarkDoorstepCalled` and scopes results to the authenticated company and
destination branch. See [Shipments API](api/IDENTITY_AND_OPERATIONS.md#shipments).
Call-center permission alone does not authorize a generic parcel PATCH.

After saving, the server dispatches SMS for `arrivalAction: 'send_sms'` or a picked-up
call with `sendSms: true`. Picked-up calls can independently opt into `sendEmail: true`.
Both channels default off. `notification` contains sent and failed counts with bounded
details, or null if staff did not select a channel. Send failures leave the outcome saved.
The call audit records the notification choices. Dispatch metadata references the attempt ID.

`POST /v1/shipments/parcels/bulk-call-outcome` accepts the same result, note, action, and
channel choices plus `confirmedSimilar: true` and 1–100 unique `parcels` with `parcelId`
and each parcel’s `expectedAttemptId` when applicable. All selected parcels must be at
the same routing stage. One transaction saves all calls or none and ends any open pickup tickets
for parcels moved from office pickup to home delivery. No SMS is sent if the
batch fails. After success, selected messages go to the main receiver of each parcel.
The response includes `updatedCount` and `notifications` with sent, failed, and skipped counts.

The former standalone `POST /v1/notification-hub/events/parcel-status-call` returns
410 after authorization. To send an arrival SMS later, use `POST /v1/notification-hub/events/parcel-status-call/resend` with
`expectedOutcome: 'arrival'`, the current unanswered `expectedAttemptId`, `sendSms: true`,
and `sendEmail: false`. This sends to the main receiver without recording another attempt.
The resend route also supports saved answered outcomes and older completed calls. New attempt
records require a matching ID when resending. The server checks the
authenticated company, destination branch, location when assigned, and current caller.

Notification Hub access requires the enabled module and either
`CanSendCallCenterNotifications` or `CanReadCallCenterParcelStatus`. Notification responses
return `{ parcelId, trackingCode, sentCount, failedCount, failures }`. Each failure includes a
channel, recipient type, and bounded diagnostic. See
[Notification Hub](NOTIFICATION_HUB_MODULE.md#call-center-integration).

`GET /v1/shipments/parcels/financial-repair/preview?search=<booking-or-tracking-code>` and
`POST /v1/shipments/parcels/financial-repair/execute` require
`CanRepairParcelFinancialState`. Both use the authenticated company and branch and only match an
exact booking or tracking code for a parcel whose source or destination is that branch. Preview
shows the current To Be Paid amount and calculates the expected amount as parcel charge minus all
active principal payments, floored at zero. Execute requires a 5–500 character reason, locks and
rechecks the parcel, rejects currently delivered parcels, and changes only `plannedToBePaidPsw`.
Every change records the actor, reason, branch, old and new values, charge, and active principal
payments in the audit log. A no-op, ambiguous booking-code match, or currently delivered parcel
returns 409; missing/out-of-scope parcels return 404. Use the tracking code when a booking contains
multiple parcels. The web page is `/parcels/financial-repair`; mobile has no equivalent page.

`POST /v1/shipments/parcels/:id/reverse-delivery` also recalculates and returns
`plannedToBePaidPsw` after voiding recipient payments. It derives this amount from the parcel
charge minus remaining active principal payments. For confirmations made after migration `0074`,
the parcel stores its pre-delivery status and confirmation details plus payment IDs. Reversal
restores that status and voids only payments from the confirmation. Earlier payments remain valid.
The linked delivery state and pickup ticket are restored when applicable. A payment or delivery
change during reversal causes the transaction to fail rather than leaving status and balance out
of sync. Apply migration `0074` before deploying this server behavior; older delivered parcels
without snapshots use the legacy status and payment fallback.

The same endpoint reverses a return delivered to its original sender (`RETURNED_TO_SENDER` with a
return tag) when called from the original source branch. It restores `RETURN_TO_SOURCE`, clears the
handover evidence but keeps the source arrival and return charge, and voids only the payments
collected at that handover. The response has the same fields. A return with no recorded handover
returns 409.

## Contract Authority

`POST /v1/payments/collect-sender-and-process` assigns first processing confirmation to the
authenticated cashier's active session, replacing a provisional parcel entry-session link and
preserving the creator. This covers paid, split, and zero-payment To Be Paid confirmation,
including self-service bookings. Parcel locking gives concurrent confirmations one owner;
principal collection for a parcel whose saved method is CREDIT returns 409 before creating a
payment or tax item. This guard also covers the generic payment creation endpoint. A legacy credit
parcel can be confirmed with no amount; account repayments use the customer credit workflow.
Credit booking requests with a sender payment or receiver balance return 400.
Repeating confirmation preserves ownership. Missing/deleted/wrong-company/wrong-source-branch
parcels return 404 even without a payment; missing active sessions return 403. First processing
adds `PARCEL_SENDER_PROCESSED` audit metadata with current/prior session IDs. Immediate delegated
creation rejects a changed authorized session with 400 before persistence. Schemas/permissions
are unchanged.

`GET /v1/cashiers/my-daily-sales?date=YYYY-MM-DD` returns the authenticated cashier’s transactions
for one GMT day. The server takes company, branch and cashier from authentication. Only
`date` is a report parameter. Missing or invalid calendar dates fail validation, unauthenticated
requests return 401, and missing cashier identity, branch, company or qualifying permission
returns 403. Access requires `CanReadCashierSessions` or `CanViewReportCashierShifts` plus
cashier user type or assignment. The response sets `Cache-Control: no-store`.

The response includes `date`, `generatedAt`, `transactions`, `totals` and `byMethod`.
Each transaction has a `kind` of `payment` or `credit`, an ID, `occurredAt`, nullable
receipt and void fields, booking, tracking, route and gross amount. Payment rows also
include payer, cashier type, method, component, charge label, tax and net amounts.
`totals` contains `posted`, `voided`, `grossPsw`, `netPsw`, `taxPsw` and separate
`creditPsw`. Method counts and amounts exclude voids and credit issued. All amounts
are in pesewas. An empty day returns empty lists and zero totals. See
[My Daily Sales](CASHIER_PAYMENTS_AND_SHIFTS.md#my-daily-sales).

Daily Cashier Sales To Be Paid rows and current-session totals require recorded session ownership,
with report date/location derived from the session/owning cashier rather than parcel creation.
Pending, deleted, unlinked, and contradictory processor/session records are excluded; historical
valid links need no backfill. See [cashier confirmation ownership](CASHIER_PAYMENTS_AND_SHIFTS.md#confirmation-owns-the-to-be-paid-report).

Swagger UI at `/docs` and OpenAPI JSON at `/docs/json` from the running server are authoritative for exact methods, schemas, validation, and response bodies. These documents explain the stable domain surface and access rules.

Every protected endpoint must enforce authentication, permission, company-module availability where applicable, company scope, branch/location scope, and any required operational assignment. Hiding a client route is not sufficient authorization.

Cashier session delegation endpoints and `completeToBePaid` booking creation are documented in
[Identity and parcel operations](api/IDENTITY_AND_OPERATIONS.md). Delegation is scoped to the
owning cashier's active session; the processed parcel records that cashier as `processedBy`.

## Shared Conventions

- JSON is used for ordinary request and response bodies.
- Upload endpoints use multipart data and store objects through the configured S3/MinIO service.
- Errors use the shared server error model and request ID.
- Dates and money must follow the endpoint schema; clients must not infer business totals.
- Retried mutations must use the domain's duplicate-protection or idempotency behavior.
- Public self-service and application-update endpoints expose only their explicitly documented limited surface.

### Error display contract

Server failures use the normalized shape
`{ "error": { "code": string, "message": string, "status": number, "details"?: object } }`.
Web and mobile clients recursively read the server `message` from direct responses, transport
`response`/`body`/`data`, nested `error`/`detail`/`cause`, and validation `errors`. User-facing alerts, inline failures, and toasts must
show that server message when it exists; feature-specific text is only a fallback for network,
empty, or non-JSON failures. Clients must not replace a supplied authorization, validation,
conflict, rate-limit, or business-rule message with a generic “failed” message.
Web query failures are surfaced by the shared API boundary, while mutation screens add their own
contextual toast through the same parser. Duplicate identical global messages are suppressed.

The shared API rate limit is per HTTP method, route, and client identity (valid signed access
token when present, client IP otherwise). It uses a fixed window beginning with the first request; a
rejected request does not extend that window. The standard default remains 120 requests per 60
seconds. Staff API `GET` requests with a valid, unexpired signed access token have a 5× read allowance (600 per
60 seconds by default) so routine list/search work is not throttled. This does **not** grant
access: route authentication and permissions still apply. Authenticated `/auth/me/*` reads use
the staff-read allowance. Public tracking, sign-in/refresh,
self-service, application-update routes, anonymous requests, and non-GET methods keep the
standard limit even if a bearer header is supplied. `OPTIONS` preflights do not consume quota.
`RATE_LIMIT_MAX_REQUESTS`, `RATE_LIMIT_WINDOW_SECONDS`, and
`RATE_LIMIT_STAFF_READ_MULTIPLIER` configure these limits. Response headers report the applied
limit, remaining count, window, and policy; `429 RATE_LIMITED` also carries `Retry-After` and
the message above for web, Electron desktop, and mobile clients. Once the original window
expires, the next request starts a fresh quota. The first rejected request per window is logged
with method, path, policy, and limit but without credentials or client IP. Clients should avoid
immediate repeated retries.

QA scenarios:

1. Return `429 RATE_LIMITED` from any authenticated list request and verify the web and mobile UI
   shows “Too many requests. Please retry shortly.”
   Repeat requests while limited and verify the original window still expires on time.
   Verify a staff `GET` receives the configured read allowance, while a write, public tracking,
   sign-in, and preflight retain their respective standard or exempt treatment.
2. Return a nested validation error from a mutation and verify its first actionable validation
   message is displayed.
3. Return a plain-text error body and verify direct-fetch screens show that text.
4. Simulate an offline or empty response and verify the relevant feature fallback is displayed.

## Location Capabilities and Self-Service Customer Corrections

Location create/update bodies accept optional booleans `canSend` and `canReceive`;
create defaults to true for each, and omitted update fields retain existing values.
Location DTOs/options return both flags. `GET /v1/locations/options` accepts optional
`canSend`/`canReceive` filters. Destination booking clients request `canReceive=true`.
Selected booking source/destination locations are validated in the booking transaction;
invalid scope/deleted locations or disabled required services fail with HTTP 400 before
creation. Migration `0082_location_service_capabilities` must be applied first. See
[Location services](PLATFORM_AND_ACCESS.md#location-sending-and-receiving-services).

Booking/standalone creation and explicit destination/pickup-location edits resolve an omitted
pickup location to the destination's sole active receiving location. Multiple receiving locations
require a choice (400). Foreign/deleted/non-receiving choices return 400. A branch without active
locations retains branch-level receiving; active locations with receiving disabled block the request.
This validation also runs inside single/bulk/consignment receipt transactions for legacy parcels.
Current mobile booking and web/desktop/mobile self-booking completion clients require a nonempty,
validated pickup location even for branches without configured locations. They block loading,
failed/empty lists and stale choices; their frontend input types require a string location ID.

`POST /shipments/parcels/:id/mark-received` accepts optional `{ receivedBy, receivedAt, status }`;
`receivedBy` is ignored in favor of the authenticated user, and status must be omitted or 3.
It returns `{ id, receivedAt }`. It requires `CanReadParcelIncoming` or `CanReadParcelScan`, the
current receiving user's company/destination branch, status 2, no stored receipt timestamp and
an undeleted/unconfirmed parcel. Status-only `PATCH /shipments/parcels/:id` with `{ status: 3 }`
uses the same operation and receiving permissions for old mobile clients; mixed arrival/edit
payloads return 400. Both routes write location, status, receiver and receipt time atomically.
For both routes the receiving company/branch comes from the authenticated session, including
its validated switched branch, rather than from the user's assigned branch. Body-supplied
scope cannot override it. The active actor is still checked against that company.
Missing/foreign/wrong-branch/deleted records return 404; already-received/progressed/confirmed
records and concurrent repeats return 409. A stale consignment item or invalid bulk member rolls
back all receipt changes. See [Arrival consistency](PARCEL_OPERATIONS.md#pickup-location-and-arrival-consistency).

`PATCH /v1/self-service/drafts/:id/customers` requires `CanCompleteSelfServiceBookings`,
company/branch scope, `sender`/`receiver` (`fullname`, `phone`, nullable/optional `phone2`)
and `expectedUpdatedAt`. It returns the updated draft. Updating a matching saved customer
also requires `CanUpdateCustomers`. Invalid names/phones return 400/422, missing/expired
or foreign drafts return 404, permission failures 401/403, and stale versions, another
staff member's claim, conflicting customer numbers or finalized drafts return 409.
Profile, draft and audit writes are atomic; no booking or payment is created. See
[Staff customer corrections](SELF_SERVICE_BOOKING.md#staff-search-and-customer-corrections).

`PATCH /v1/self-service/drafts/:id` (used by web and mobile) has the same permission, scope,
contact validation, claim/stale checks and atomic audit behavior, and additionally requires
`parcelContent` and `parcelValueCedis`, with optional `destinationBranchId` and optional/null
`destinationLocationId`. Without `destinationBranchId` the draft destination is kept. It returns the updated draft. An invalid destination (source branch,
head office, other company) or location not receiving for that branch, blank contents or a
negative/non-numeric value returns 400; schema violations return 422.

Authenticated receiving requests bypass the shared request quota: in-transit parcel GET
searches, parcel details, consignment receiving reads/receive/close, parcel mark-received,
and PATCH arrival confirmation. Authentication and endpoint permissions still apply;
other parcel updates and invalid/unsigned/public traffic keep their quotas. See
[Receiving quotas](MOBILE_FRONTLINE_WORKFLOWS.md#scan-to-receive-request-quotas).

## Customer website messages

Customer website messages use public `POST /v1/public/contact` and staff-only
`GET /v1/customer-messages`, `GET/PATCH /v1/customer-messages/:id`. They use dedicated
storage and read/manage permissions, separate from internal ticketing. See
[Customer website messages](CUSTOMER_WEBSITE_MESSAGES.md) for payloads, limits,
retry behavior, permissions and deployment requirements.

## WhatsApp Messaging and Digital Receipts

- `GET /v1/whatsapp/availability`, `GET /v1/whatsapp/settings`, `PUT /v1/whatsapp/settings/provider`,
  `PUT /v1/whatsapp/settings/events/:eventCode`, `POST /v1/whatsapp/settings/test`: see
  [WhatsApp messaging](WHATSAPP_MESSAGING.md#api-summary). Secrets are never returned.
- `GET /v1/whatsapp/spend?from=&to=`, `PUT /v1/whatsapp/spend/rates`,
  `DELETE /v1/whatsapp/spend/rates/:id`: WhatsApp spend report and date-based client billing prices, see [WhatsApp spend report](WHATSAPP_MESSAGING.md#spend-report).
- Public `GET|POST /v1/public/whatsapp/webhook`: Meta verify-token handshake and signed delivery
  status callbacks (403 on a bad token or signature).
- `GET|PUT /v1/digital-receipts/customers/:id/preference`, `GET /v1/digital-receipts/parcels/:id/options?kind=`,
  `POST /v1/digital-receipts/parcels/:id/send`: see [Digital receipts](DIGITAL_RECEIPTS.md#other-api).
- Public `GET /v1/public/receipts/:token`: `{ kind, bookingCode, issuedAt, summary, html }`. Unknown,
  expired, malformed or module-disabled links all return 404.
- `POST /v1/payments/receiver-otp/request` accepts optional `channel: 'sms' | 'whatsapp'` and
  returns `{ expiresAt, channel }`.

### Daily pickup queues

`GET /v1/pickup-queues/branch/:branchId/cards?paymentBucket=TP|SP&todayOnly=true` returns active
queue cards for the Ghana calendar day (midnight UTC). Both queue boards default to today;
`todayOnly=false` includes earlier open tickets for eligible parcels on the cards endpoint.
Branch queue reads and parcel ticket reads require the requesting user's company to match the
branch or ticket. Requests outside that company return 404.
Parcel lists for Awaiting Pickup and details for awaiting parcels default to today's open ticket.
Other list/search requests can set `pickupQueueTodayOnly=true` to restrict queue fields while
retaining unqueued search results. General parcel lists return at most one queue row per parcel;
the dedicated reassignment list can still find a picker recorded on a legacy active ticket.

Use `POST /v1/pickup-queues` with `CanCreatePickupQueue` at the parcel's destination branch.
The assigned receiving location must have `usePickupQueue` enabled. Repeat requests return
the existing ticket for today at that location. A new ticket ends previously open tickets for the
parcel and issues `P-MM-DD-serial` or `T-MM-DD-serial`. Locations expose `usePickupQueue` on
read and accept it on create and update under their existing permissions.

`PATCH /v1/pickup-queues/:id/hold` accepts `{ comment }` with a nonblank comment up to 500
characters. Pass null to resume. It requires `CanCreatePickupQueue` and an active ticket for
today at the authenticated destination branch. Office pickup and receiver payment require
today's open, unheld ticket when the parcel's receiving location uses queues. A missing or
held ticket returns 409. A receiver payment already awaiting signature retains its original ticket
for confirmation, including across midnight.

## Receiver Pickup OTP

New pickup codes expire after 10 minutes. SMS templates receive `expiresInMinutes: 10`.
`GET /v1/payments/receiver-otp/session?parcelId=...&targetReceiver=main` requires
`CanCreateReceiverPayments` or `CanCompleteOfficePickup` and scopes the parcel to the
authenticated company and destination branch. It returns `null` when no session can resume,
or `{ sentAt, expiresAt, channel, phoneSlot, verificationToken }` with `Cache-Control: no-store, private`.
Unverified sessions return a null token and their code expiry. A verified session can return a
live, unconsumed token and its expiry to the officer who requested the code. The response contains
no code or code hash. The same route accepts `targetReceiver=second` for a linked second receiver.
Out-of-scope parcels return 404, missing authentication returns 401, and missing grants return 403.
Reopening a parcel loads this endpoint without sending an OTP or extending its expiry.

`POST /v1/payments/receiver-otp/request` still returns `{ expiresAt }` after successful SMS
provider acceptance. It now returns HTTP 503 with a diagnostic error if dispatch fails,
including no active default provider or invalid/missing SMS configuration. The failed newly
created OTP is expired and cannot block the next request. A previously sent code is retained
when its forced replacement fails. Existing HTTP 409 behavior for an active OTP without
`force: true`, receiver/phone validation, branch OTP requirements and verification/payment
rules are unchanged. This behavior applies to web, desktop and mobile clients using the
shared endpoint. Notification dispatch logs retain the send failure. Tests:
`src/server/features/parcel-receiver-otp/otp-sms-delivery.test.ts` and
`src/server/features/notification-hub/sms-provider-payloads.test.ts`.

### Batch parcel handover

The routes below are under both `/v1/payments/office-pickup-batch-handover`
(`CanCompleteOfficePickup`) and `/v1/payments/receiver-cashier-batch-handover`
(`CanCreateReceiverPayments`). They use the authenticated destination branch. Receiver Cashier
requires an active cashier session to send an OTP and confirm.

| Route suffix                 | Request                                                                                 | Successful response                                                                     |
| ---------------------------- | --------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `GET /`                      | `telephone`, optional `after` cursor                                                    | `{ rows, next, staff }`, including balances, receiver IDs, pickup offices, and blockers |
| `POST /otp/request`          | `{ telephone, items, channel }`                                                         | `{ id, expiresAt, resendAt }`                                                           |
| `POST /otp/verify`           | `{ id, otp }`                                                                           | `{ verificationToken, expiresAt }`                                                      |
| `POST /confirm`              | `{ id, telephone, items, verificationToken, signature?, associateId?, paymentMethod? }` | `{ parcelIds, alreadyConfirmed }`                                                       |
| `POST /signature/request`    | `{ id, telephone, items, verificationToken }`                                           | `{ requestId }`                                                                         |
| `GET /:id/signature`         | Initiating staff member's OTP session ID                                                | Request, parcel list and signature preview, or `null` when unavailable                  |
| `POST /:id/signature/cancel` | `{ requestId }`                                                                         | `{ cancelled: true }`                                                                   |

`items` is an array of 2–20 unique `{ id, receiverId, principalPsw, storagePsw }` quotes from
the search response. `channel` is `sms` or `whatsapp`. The signature accepts
`{ source: 'touchscreen', signatureImage }` on all clients. Receiver Cashier also accepts
`{ source: 'topaz', signatureImage, sigString }` from Desktop and
`{ source: 'wacom', signatureImage }` from the browser or Desktop. Receiver Cashier requires
`paymentMethod` (`cash`, `telecel`, or `airtel`). Office pickup collects zero payment.
Search and proof responses use `Cache-Control: no-store`.

After OTP verification, the initiating client can request a single mobile signature for the
immutable selection. `GET /v1/payments/batch-handover-signatures` returns `{ rows, next }`,
accepting optional `search` and `after`. It uses the authenticated company/destination branch
and filters each workflow by its permission. Rows include request/session IDs, workflow,
telephone, expiry, signing time and parcel references. They exclude codes, tokens and drawings.
`POST /v1/payments/batch-handover-signatures/:id/signature` accepts
`{ requestId, signature: { source: 'touchscreen', signatureImage } }` with
`x-vipex-client: mobile`. It returns `{ signedAt }`. Request/capture reject a changed selection
with 409, outside scope or expired captures return 404, and wrong client/permission returns 403.
Request and capture recheck member eligibility. Polling and status responses use no-store.
The first capture wins. A replacement request gets a new ID and rejects previous-dialog saves.
`POST /confirm` uses the saved capture when a remote request is active and requires that capture
before completing. Otherwise the client supplies its local `signature`. Confirmation still
checks the initiating staff member's proof and commits all payments/deliveries atomically.
Migration `0101_batch_mobile_signature` is required. See
[Receiver Cashier signatures](RECEIVER_CASHIER_SIGNATURES.md#batch-handover).

Single-parcel Receiver Cashier signature requests now save a payment plan without posting money.
`POST /v1/payments/receiver-handovers/:parcelId/confirm` records payment and delivery atomically
after signature review; failed confirmation leaves both unpaid and undelivered. Existing pending
requests with already-posted payments confirm without another charge. See
[request/confirmation responses and validation](api/IDENTITY_AND_OPERATIONS.md).

`GET /v1/payments/receiver-handovers` also matches sender/receiver names and primary/secondary
contact phones, the second receiver's name and phones, plus saved/current collector names and
phones. The main web/Desktop Receiver
Cashier search includes this pending list, so another authorized cashier at the destination
branch can find an earlier handover. Requests are not restricted to the initiating operator or
day; financial, signature and ticket confirmation guards remain enforced.
Send `wait=0` for an immediate check. Omitting `wait` preserves the four-second long poll for
older clients. With `since` plus `ifChanged=1`, a quiet check returns `{ unchanged: true, revision }`
until the database recheck is due. An exact `parcelId` and `handoverId` recheck after four seconds.
List pages recheck after 15 seconds. Both return a fresh page sooner on a local branch change.
Omitting `ifChanged` returns a full page on each response.
Each row also returns `receiverName` (parcel snapshot, else current customer name),
`receiverTelephone` (current primary phone, nullable) and `parcelDetails` so clients can show the
booking code and receiver instead of internal IDs. Web/Desktop Receiver Cashier also reads
`GET /v1/payments/batch-handover-signatures` (filtered to `receiver-cashier` rows) for its
Multiple-parcel signatures list.

For a legacy pending handover whose original cash collection did not physically occur, System
Admin can preview `recover-unpaid-receiver-handover` through `POST /v1/maintenance/runs` with
`params: { bookingCode }`. Execution requires that admin's fresh, unchanged preview and
`confirmNoCashReceived: true`. It voids the original cash principal/storage entries, excludes their
unfiled tax, restores the balance and saves a deferred plan while retaining the signature.
It creates no replacement collection until another authorized cashier confirms receipt.
Electronic payments, filed/reviewed tax, journals, saved daily cash confirmations and bank
settlements block recovery. See [maintenance validation and QA](SYSTEM_MAINTENANCE.md#recover-an-unpaid-receiver-cashier-handover).

Missing permissions or a proof for another selection return 403. Wrong OTP returns 400, an OTP
session outside the staff member’s scope returns 404, and expired codes, resend cooldown, changed
eligibility or a missing ticket return 409. Delivery-provider failures return 503. Confirmation
writes all parcels, payments and queue updates in one transaction. Retrying with the completed
batch’s verification token returns `alreadyConfirmed: true`. Batch codes and proofs are scoped
separately from individual parcel OTPs. See [Parcel operations](PARCEL_OPERATIONS.md#hand-over-multiple-parcels).

### Self-service booking

Self-service public `POST /v1/self-service/drafts` returns `bookingsCompleted` and nullable
`nextSession` alongside `draftId` and `expiresAt`. One QR scan permits five successful submissions
within its original 15-minute deadline. A company and normalized sender phone may make five
submissions within 15 minutes of the first. The fifth starts a new 15-minute cooldown, returns
`bookingCooldownUntil`, and ends the continuation. During cooldown, new submissions receive
429 with `Retry-After` and `error.details.retryAfterSeconds`. Matching POST retries recover the
saved result. Changing details under a consumed token returns 409. See [Self-service booking](SELF_SERVICE_BOOKING.md).

Public `POST /v1/self-service/drafts/group` (header `x-self-service-session`) saves one sender's
booking for 2–5 receivers. Body: `branchId`, `sender` (`fullname`, `phone`, optional `phone2`),
`receivers[]` (each `receiver`, `destinationBranchId`, `parcelContent`, `parcelValueCedis`),
`termsAccepted: true` and `termsVersion`. Fewer than 2 or more than 5 receivers returns 400.
All drafts, the token consumption, one sender-quota count and the receipt commit together; any
invalid receiver returns 400 and saves nothing. The response matches the single endpoint
(`draftId` is the first draft) plus `groupId` and `drafts: [{ draftId, position }]`. Retries,
409, 410 and 429 behave as for single drafts. Staff draft lists return nullable `groupId`,
`groupPosition` and `groupSize`. Requires migration `0106_self_service_draft_groups`.
Public phone lookup allows 15 calls per session token and 300 per IP per hour.

Delivery Cashier can manage a second receiver before rider handover, including Address Collected
and Dispatched parcels, through the existing permission-guarded receiver endpoint.
Mobile uses `PUT /deliveries/dd/:parcelId/second-receiver` to add a missing contact as the assigned
rider with `CanCompleteDoorstepDelivery`. It accepts `fullname` and a 10-digit primary `telephone`
and returns the saved contact's `secondReceiverId`, `secondReceiverName` and `secondReceiverPhone`.
Rider handover uses `handoverTarget` to select a linked recipient. A conflicting contact or stale
selection returns 409. See [Identity and operations APIs](api/IDENTITY_AND_OPERATIONS.md).

The shift-session cashier sales clients derive separate Delivery Cashier **Delivery fees received**
and **To Be Paid received** summaries from existing `GET /reports/daily-cashier-sales` transaction
fields (`cashierType`, `component`, `grossAmountPsw`). No response or permission changes are
required. The API continues to exclude voided payments and apply report scope. See
[Cashier payments and shifts](CASHIER_PAYMENTS_AND_SHIFTS.md#delivery-cashier-received-summary)
for component classification, outstanding-versus-received labels, printing and QA.

Parcel information editing now also accepts the parcel's source branch when the authenticated
actor has `CanUpdateParcels`; receiver fields still additionally require `CanUpdateCustomers`.
`POST /shipments/parcels/:id/edit-information` keeps its existing request and response. Actor
permissions and company/branch scope come from authentication, not the request body. Source Edit
is exposed on Processed Parcels / Consignment, In Transit Outgoing and Super Search on web/desktop.
Third branches and other companies remain rejected. See
[Parcel Operations](PARCEL_OPERATIONS.md#correcting-a-receiver-from-a-parcel).

Parcel destination change uses `GET /shipments/parcels/:id/destination-options` (returns
`restriction`, `phase` (`pre_dispatch`, `in_transit`, `forward`), current `sourceId`/`destinationId`/`pickupLocationId` and active branches with
receiving-enabled locations; branches are empty when restricted) and
`PATCH /shipments/parcels/:id/destination` with `destinationId`, optional `pickupLocationId`,
`expectedDestinationId`, `expectedPickupLocationId` and a 5–500 character `reason`. Both require
`CanChangeParcelDestination` and are scoped to the authenticated company. Responses: `404` outside
the company, `409` for delivered/home-delivery/return statuses, a pending Receiver Cashier signature, open reconciliation or storage clearance, paid/waived storage on a forward, or stale expected values, `400` for
the source branch, inactive branch or invalid/ambiguous pickup location. Success returns
`{ id, changed }`. See [Parcel Operations](PARCEL_OPERATIONS.md#changing-a-parcel-destination-from-super-search).

Source-branch sender reassociation now uses `GET /shipments/parcels/:id/sender-candidates` and
`POST /shipments/parcels/:id/correct-sender`, guarded by both parcel/customer-update permissions.
The selected customer must already own the exact entered primary/secondary number; the change
is isolated to one parcel and audited atomically. Sender credit history blocks reassociation
pending Accounts reconciliation. See [Identity and operations APIs](api/IDENTITY_AND_OPERATIONS.md).
Booking customer-name popups on web/mobile reuse existing lookup and customer PATCH endpoints;
no customer-directory read grant is needed for minimal booking lookup.

## Parcel tax data generation

`GET /v1/accounting/tax-data/options`, `/counts`, and `/records` support daily
booking-cohort tax selection by source/destination route. Options return `{fromBranches,toBranches}`;
`destinationBranchId` narrows the destination and `maxOccurrences` (1–500) caps total records
across pages. Counts remain the full paid-amount/occurrence distribution. `POST /v1/accounting/tax-data/export` returns an XLSX
attachment; `/confirm` marks selected parcel tax flags with transactional audit.
All require accounting module access, `CanReadAccounting`, and authenticated
company/source-branch scope; confirmation additionally requires `CanConfirmParcelTaxData`.
See [Parcel Tax Data Generation](PARCEL_TAX_DATA.md) for queries, responses, validation,
recorded tax definitions, optimistic revalidation, and supported clients.

## Location contact and SMS template variables

`POST /v1/locations/` and `PATCH /v1/locations/:id` accept optional `telephone` (string up
to 30 characters or null). Values are trimmed; null/blank clears and omission preserves on
update. GET detail/list/options responses include nullable `telephone`. Existing location
grants apply. Migration `0089_location_telephone` must run before this backend is deployed.

SMS settings event catalogs and bulk-template validation now accept `locationName` and
`locationPhone`. These resolve from the appropriate assigned location, with no branch-phone
fallback. Missing values render empty. No default template bodies or request shapes for
SMS sending change. See [SMS location context](NOTIFICATION_HUB_MODULE.md#location-name-and-telephone-sms-variables).

### Customer parcel credit settlement

- `GET /v1/customers?customerType=0|1|2|3|4|5`: filters Individual/Business/Family/Friends/Director/Staff before paging;
  still requires `CanReadCustomers` and company scope.
- `GET /v1/customers/:id/credit/parcels` (`CanReadCustomers`) and
  `GET /v1/customer-wallet-credit/accounts/:customerId/open-parcels`
  (`CanCreateCustomerWalletCreditPayments`, enabled `customer_wallet_credit`) return
  all outstanding parcels with booking/tracking codes and integer pesewa totals.
- Both `POST /v1/customers/:id/credit/payments` (`CanUpdateCustomers`) and
  `POST /v1/customer-wallet-credit/accounts/:customerId/payments` (finance permission
  and module above) require `{ parcelIds: string[], amountCedis: number|string,
referenceId?: string|null, notes?: string|null }`. Select 1–200 distinct owned
  parcels and pay their exact outstanding sum. No partial or unallocated payment.
  Return `{ id, allocatedAmountPsw, unallocatedAmountPsw: 0, allocations }`.
  Validation/mismatch: 400; unavailable/settled/conflicting payment: 409; foreign
  customer: 404. Existing unallocated payment credit also returns 409 for finance
  review. Payment, allocations, and audit commit atomically.
- `PATCH /v1/shipments/parcels/:id/credit-charge` (`CanUpdateParcelCharge`) accepts
  `{ chargeCedis, expectedChargePsw: 0, method: 4, reason }` for a legacy zero charge only.
  Returns **202** `{ id, status: "PENDING_APPROVAL" }` without changing the parcel or debt.
  Positive charges cannot be edited. Requires approved sender credit, no principal payments
  or existing parcel credit, no conflicting reconciliation and an eligible parcel state.
- `GET /v1/shipments/parcels/charge-corrections` requires either `CanUpdateParcelCharge` or
  `CanApproveParcelCharge`; query `page`, `search` (booking/tracking), `parcelId`; response
  `{ data, hasNextPage }`, 20 per page, scoped to the current company.
- `POST /v1/shipments/parcels/charge-corrections/:id/review` (`CanApproveParcelCharge`) accepts
  `{ approve: boolean, note?: string }`. A different staff member must review it; rejection
  needs a reason. Approval rechecks current state and credit availability, atomically updates
  charge and method CREDIT, posts sender debt and audit, and returns `{ id, status: "APPROVED" }`.
  Rejection returns status REJECTED without changing parcel finances. Invalid inputs: 400;
  insufficient permissions/inactive staff: 403; missing/foreign records: 404; paid/changed/
  already-reviewed or self-approved requests: 409. Only one pending request per parcel.
  Live role grants are checked even for older native-session permission snapshots.
- Existing `GET /v1/shipments/parcels/:id/history` includes charge request, approval/applied,
  and rejection events with old/new charge and payment method, reasons, review notes, request
  reference, event timestamps and actor attribution. Request/decision audits are transactional;
  approved corrections remain visible after the charge is nonzero. Existing parcel history
  read permissions continue to apply.
- Customer `GET /v1/customers/:id/transactions` includes `paymentStatus` (PAID, TO_BE_PAID,
  PARTIAL, CREDIT or CHARGE_MISSING), `paidPrincipalPsw` and `creditPaidPsw`. Status uses active
  principal payments per parcel and credit allocations, excludes voided payments/fees, ignores
  cash anomalies for CREDIT, and never treats a zero charge as Paid.
- Ordinary new parcel charges must be at least GHS 0.01, including agent completion of
  self-service drafts. Unpriced drafts are not yet booked parcels.

Web and desktop expose these flows. Other API clients must adopt explicit parcel
selection; old amount-only credit payment requests are rejected. Details and
failure handling: [Customer Wallet & Credit Control](CUSTOMER_WALLET_CREDIT_MODULE.md).

## Customer charge exemptions

CRM customer types now accept 0–5 (Individual, Business, Family, Friends, Director, Staff).
Booking lookup returns `customerType`. The server resolves eligibility per parcel. Staff to Individual or Business requires a charge of at least GHS 0.01 and accepts sender payment or To Be Paid. Supplying a receiving employee fails. Staff to Staff remains free. Clients
cannot supply the authoritative exemption. Exempt parcels must have zero charge, receiver balance
and sender payment, with no CREDIT settlement or later charges. Only Staff-exempt parcels require
`relatedStaffId` in booking/direct parcel creation and agent self-service completion requests.

`GET /v1/shipments/bookings/receiving-staff-options?destinationId=...` requires
`CanCreateBookingWithParcels`; `GET /v1/self-service/receiving-staff-options?destinationId=...`
requires `CanCompleteSelfServiceBookings`. Both return `{ id, fullname, employeeNumber }` for active
HR employees at the destination branch in the authenticated company. Staff selection is rechecked
at booking; invalid selections fail atomically. Agent draft reads/claims/edits include
`senderCustomerType` and `receiverCustomerType`.

Parcel responses expose `chargeExemptCustomerType`, `relatedStaffId` and
`relatedStaffNameSnapshot` where applicable. Verified sticker responses accept status `EXEMPT`
with `amountCedis: 0` and an optional `relatedStaffNameSnapshot`. New column migration `0092`
is required before backend rollout. Old clients need updating to create/print exempt parcels.
See [Customer charge exemptions](CUSTOMER_CHARGE_EXEMPTIONS.md) for the complete contract and QA.

## Pickup queue live updates and ticket creation

- `GET /v1/pickup-queues/branch/:id/cards` accepts `locationId`, `paymentBucket`, and
  `todayOnly`. Cards include the ticket's pickup location name and telephone.
  `GET /v1/pickup-queues/branch/:id/locations` lists enabled pickup locations.
- `POST /v1/pickup-queues` issues a ticket independently for each eligible parcel. Its response
  includes `smsStatus` (`sent`, `failed`, `existing`, or `not-requested`) alongside the
  existing `smsSent`. A repeated issue reuses the current ticket and does not resend SMS.
- `GET /v1/shipments/parcels` supports an exact current-day queue code in `parcelCode`
  with `pickupQueueTodayOnly=true`. `GET /v1/shipments/parcels/shelf-picker?assignedToMe=true`
  filters assignments using the authenticated user.
- The communication WebSocket is served at `/v1/communication/ws`; `/v1/communication/ws/` (trailing slash, sent by mobile builds up to 2026-12) is accepted as the same endpoint.
- The WebSocket channel at `/v1/communication/ws?channel=pickup-queues` requires queue or
  handover access and an assigned branch. Its `pickup-queue.changed` event invalidates branch
  queue data. `pickup-queue.assigned` is sent to the newly assigned picker. Events are published
  after the database commits. Clients reload their authorized list and reconcile on reconnect.
  `receiver-handover.changed` is sent only to users with `CanCreateReceiverPayments` on that
  branch when a receiver handover is requested, signed, confirmed or has its delegation
  cancelled. It is published through PostgreSQL `NOTIFY vipex_receiver_handover` (payload
  `[companyId, branchId]`) so every API process forwards it. Clients then call
  `GET /v1/payments/receiver-handovers` without `since`/`ifChanged`. While connected they poll
  every 60 seconds as a safety net; when disconnected they poll every 4 seconds (dialog) or 7.5
  seconds (lists).
  Web, Desktop and mobile live boards merge bursts of events into one reload and wait at least
  two seconds after a reload finishes before starting the next. A change during a reload still
  produces one follow-up reload.

## Parcel booking, returns and rider handover updates

- Desktop, web and mobile use `POST /v1/self-service/drafts/:id/claim` to reserve an available
  branch draft and `POST /v1/self-service/drafts/:id/unclaim` to release it. Both require
  `CanCompleteSelfServiceBookings`. Release also requires the current claim holder and returns
  the updated pending draft with its saved details and expiry preserved. A claim conflict or
  stale release returns 409, an expired draft returns 404, and another branch's draft is forbidden.
  Completion requires the claim holder and a valid `pickupLocationId`. Booking creation and
  the final draft write are atomic.
- Standard booking parcels and agent self-service completion accept `homeDeliveryRequested`,
  defaulting to false. Parcel details and lists return this flag. Receiving a flagged parcel
  saves Home Delivery Requested as part of the normal arrival transaction.
- `GET /v1/shipments/parcels/:id/second-receiver/lookup?telephone=...` reuses the destination
  branch and `CanManageParcelSecondReceiver` checks. Pass ten digits. It returns `{ fullname }`
  with null for no match or 409 if the match is the parcel's main receiver.
- `POST /v1/shipments/parcels/:id/return-to-source` accepts optional `returnChargeCedis` and
  returns the saved `returnTag` and `returnChargePsw`. `GET /v1/shipments/parcels/:id/return-sticker`
  requires `CanReadParcels`, the sticker module, and an authenticated source or destination
  branch. Return tags are valid internal parcel search terms.
- `POST /v1/deliveries/dd/:parcelId/otp/request` sends an OTP for `targetReceiver` and returns
  its 10-minute code deadline and resend time. `GET /v1/deliveries/dd/:parcelId/otp/session` takes the
  same target as a query parameter and returns the active code deadline or verified token with its
  expiry, or null once neither is valid. The session response uses `Cache-Control: no-store`.
  `POST /v1/deliveries/dd/:parcelId/otp/verify` takes the target and six-digit `otp`. It returns
  a three-hour handover token. An incorrect code returns 400, while expired, absent, or
  exhausted codes return 409. Repeating a correct code while that code and its token are
  current returns the original token with its original expiry. The 60-second resend cooldown applies per parcel,
  assigned rider, and receiver target. A code or token verifies only its own target. All routes
  require `CanCompleteDoorstepDelivery` and the authenticated dispatched assignment. A successful
  OTP handover expires the assigned rider's active codes and verified tokens for both targets.
- The rider’s current delivery list returns `hasPendingDeliveryChange` for each stop.
  Mobile uses this field to enable or block OTP and handover actions after a refresh.
- Rider delivery change requests accept `additionalDeliveryFeeCedis` to add to the saved fee.
  Existing clients can continue sending the replacement `requestedDeliveryFeeCedis`. Supply
  one field. Branch approval applies the new address and total.

### Receiver cashier delegation

`GET /v1/cashiers/receiver-delegation` returns eligible cashiers, current assignments and the
authenticated cashier's delegated work report at the active branch. `POST` accepts
`{ delegateId, mode }` with `assist` or `cover`, and `DELETE /:id` ends an assignment.
They require `CanCreateReceiverPayments` and an active receiver or full cashier.

`POST /v1/payments/collect-receiver-and-deliver` accepts `receiverDelegationId` from the
assigned delegate. It requires a verified OTP requested by that delegate and creates a pending
signed handover. `POST /v1/payments/receiver-handovers/:parcelId/confirm` continues to require
Vipex Desktop. In Assist, only the session owner can confirm. In Cover, the assigned delegate
can also confirm during the assignment. The original cashier's session receives the payment.
The original cashier can cancel a pending handover at
`POST /v1/payments/receiver-handovers/:parcelId/cancel-delegated` with `{ handoverId }`.
The session close endpoint returns 409 while a delegated handover is pending.

### Customer Service complaint attachments

`POST /v1/customer-service/tickets` accepts an optional `attachments` array with `fileName`
and a base64 `dataUrl` per file. Maximum limits are five files, 5 MB for each file and
12 MB for the full attachment set. Supported types are common photo and audio formats.
The ticket and attachment records are committed together after storing the files.

`GET /v1/customer-service/tickets/availability` checks the current company's Customer Service
module. `GET /v1/customer-service/tickets/:id/attachments` lists attachment metadata, and
`GET /v1/customer-service/tickets/:id/attachments/:attachmentId` serves the private file.
Both attachment endpoints require authentication and the company's enabled module.

### Supply chain list search

These list endpoints accept the optional `search` query parameter (the shared pagination
`search`; blank or missing means no search). The term is trimmed, cut to 100 characters and
matched case-insensitively as "contains"; `%`, `_` and `\` match literally. It is always bound
as a parameter. The search adds to the existing company scope, filters and permissions:
related products, locations, suppliers, purchase orders and demands are looked up only inside
the caller's company. Paging and `totalRecords` reflect the filtered rows.

| Endpoint                                     | Permission                               | Matches                                                                                                                                     |
| -------------------------------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /v1/procurement/goods-receipts`         | `CanReadProcurement`, procurement module | Receipt number, note, purchase order number, supplier name                                                                                  |
| `GET /v1/procurement/demands/consolidations` | `CanReadProcurement`, procurement module | Consolidation number, note, source or target location name, consolidated demand number, item code or item name                              |
| `GET /v1/inventory/stock-lots`               | `CanReadStockLevels`                     | Batch number, supplier batch number, product name or SKU, location name (combines with `batchNumber`, `locationType` and the other filters) |
| `GET /v1/inventory/stock-count-sessions`     | `CanReadStockLevels`                     | Session number, notes, location name                                                                                                        |
| `GET /v1/inventory/stock-reservations`       | `CanReadStockRequests`                   | Notes, product name or SKU, requester location name                                                                                         |

Deleted inventory locations do not match by name. Example:
`GET /v1/inventory/stock-lots?companyId=…&search=B-12&page=1&pageSize=20`.

### Future customer booking merges

`GET /v1/customers/booking-merges/customers?telephone=...` returns up to 20 exact phone matches
in the authenticated company with existing contact fields, booking phone fields, merge target
and a preview version. `POST /v1/customers/booking-merges` accepts `sourceId`, `targetId`,
`sourceVersion`, `targetVersion`, `telephone`, `telephone2` and `reason`. It returns
`{ targetId, fullname, telephone, telephone2 }`. Both routes require `CanMergeCustomers`.

The source must be an active individual and the destination an active business. The two
distinct ten-digit numbers must be the complete set already saved on those profiles.
Malformed input returns 400/422, missing authentication or permission returns 401/403,
missing or foreign profiles return 404, and stale previews, repeated merges or conflicting
ownership return 409. The reason, phone order and merge are audited atomically.

Booking phone lookup returns the existing destination business and its ordered booking contacts
for either number. The booking write rejects a stale selection of the merged individual with 409. Existing parcel phone, account and pickup records retain their original values. Web and
desktop expose the administration page. All booking clients use the server routing.
See [Customer and CRM](CRM_SYSTEM.md#merge-an-individual-into-a-business-for-future-bookings).
