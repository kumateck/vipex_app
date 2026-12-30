# Route Permission Matrix

The **Delivered Parcels** navigation entry and `/reports/parcels/delivered` path check
`CanViewReportParcelsDelivered`. The Delivery Performance report in Reports Center and
both `GET /v1/reports/delivery-performance` and its `/options` endpoint check
`CanViewReportParcelsDeliveryPerformance`. The standalone page therefore needs both report
grants. Filters require no branch or user directory permissions. Head office has company
scope and other users have their current destination branch only. See
[Delivery Performance](REPORTING_MODULE.md#delivery-performance).

`GET /v1/reports/daily-cashier-sales` and its `/cashiers` and `/options` endpoints accept
`CanViewReportCashierShifts` or `CanReadAccounting`. Staff who are not cashiers can choose any
cashier in their branch scope, company-wide for head office. Cashiers without accounting access
see only their own sales. See
[Daily Cashier Sales Report](CASHIER_PAYMENTS_AND_SHIFTS.md#daily-cashier-sales-report).

The web and desktop route `/cashier/my-daily-sales` and `GET /v1/cashiers/my-daily-sales`
require a cashier user type or assigned cashier type and either `CanReadCashierSessions` or
`CanViewReportCashierShifts`. The same rule applies to mobile. Results are restricted to the
signed-in cashier at the current company and branch. Accounting access alone grants no access.
The separate shift report keeps its existing permissions. See
[My Daily Sales](CASHIER_PAYMENTS_AND_SHIFTS.md#my-daily-sales).

`GET /v1/auth/me/branch-options` and `POST /v1/auth/refresh` with `switchBranch`
require the current `CanSwitchBranch` grant on an active account. Selection is limited
to active branches and their locations in the same company. Head-office selection
requires a head-office assignment. The normal refresh request keeps its existing permissions.
See [Switch Branch](PLATFORM_AND_ACCESS.md#switch-branch).

`PATCH /v1/shipments/parcels/:id/handover-note` requires `CanUpdateParcelHandoverNote` and
the parcel’s source or destination branch. The matching `GET` accepts existing parcel workflow
grants within company and branch scope. The mobile Assignment and Shelf Picker note views use
`CanReadCallCenterAssignment` and `CanReadShelfPickerUpdate`. See
[Parcel handover notes](PARCEL_HANDOVER_NOTES.md).
`GET /v1/shipments/parcels/receiver-cashier-queue` requires `CanCreateReceiverPayments` and uses
the authenticated company and destination branch. Parcel arrival is sufficient for office pickup
eligibility, subject to the existing balance and handover rules. A call-center permission or a
recorded outcome is unnecessary. See [Office pickup before a call outcome](PARCEL_OPERATIONS.md#office-pickup-before-a-call-outcome).

## Sender return workflow

The web and desktop Returns to Source queue requires `CanReadParcelReceivingModule` and
`CanReadParcels`. The `incoming`, `received` and `history` views of
`GET /v1/shipments/parcels/sender-returns` use those same grants. The
`POST /v1/shipments/parcels/:id/receive-at-source` action also requires
`CanReadParcelIncoming` or `CanReadParcelScan`. Adding a positive return charge during arrival
also requires `CanUpdateParcels`.

The `pickup` view and its `POST /v1/shipments/parcels/:id/deliver-to-sender` action require
`CanCompleteOfficePickup`. The `cashier` view and confirmation require
`CanCreateReceiverPayments` and the confirmation requires the completing cashier’s active
session. All views and actions use the authenticated company and original source branch.
See [Parcel Operations](PARCEL_OPERATIONS.md#return-to-source-branch).

The `cashier-history` view and `GET /v1/shipments/parcels/:id/sender-return-receipt` require
`CanCreateReceiverPayments` at the original source branch. Receipt lookup does not require
an open cashier session and creates no payment.

The rider OTP request, session and verification routes require `CanCompleteDoorstepDelivery`
and the active dispatched assignment for the authenticated rider. A pending address or
delivery-fee change blocks the OTP operations.

## Pickup queue boards and live access

`GET /v1/pickup-queues/branch/:id/cards` accepts existing company parcel-read access, or the
matching Sender/Receiver Queue board grant for the authenticated branch and payment bucket.
The enabled pickup-location list accepts parcel read, ticket create or either board grant.
Issuing and holding tickets still require `CanCreatePickupQueue` at the destination branch.
The pickup-queue WebSocket channel uses the authenticated company and branch. Only the
assigned picker receives the assignment event. Live queue access is independent of the
internal communication module.

## Communication call guest links

`GET|POST|DELETE /v1/communication/calls/:id/guest-link` need the `communication_calls_livekit` module and
membership of the call's group conversation; there is no separate permission. Any member can create or stop the
link. Guests who open it use the unauthenticated public meeting join route and join without a lobby. See
[Calls](COMMUNICATION_SUITE_SPEC.md#calls).

## Communication moderation

`/communication/moderation` (Reported messages) requires `CanModerateCommunicationMessages` and the
`communication_internal` module; so do `GET /v1/communication/moderation/reports` and the
dismiss and remove-message actions. Reporting a message (`POST /v1/communication/moderation/reports`)
needs only the module and membership of the conversation. No role is granted the permission
automatically. See [Reports and moderation](COMMUNICATION_SUITE_SPEC.md#reports-and-moderation).

## Other operations

`/parcels/received-not-delivered` (**Received, Not Delivered**) requires
`CanViewReportParcelsAging`, the same grant as the Parcel Aging report. Its list and printout call
`GET /v1/shipments/parcels`, which also needs `CanReadParcels` (or
`CanReadCallCenterAssignment`). No module gate or automatic role grant is added. See
[Parcel Operations](PARCEL_OPERATIONS.md#received-not-delivered).

`/parcels/customer-corrections` and its booking/customer lookup endpoints accept either
`CanCorrectParcelCustomers` or `CanOverrideParcelCustomerDetails`. Saves require the former for
relinking and the latter for profile/name/telephone edits. These grants authorize all branches
within the authenticated company until handover/delivery confirmation. They add no module gate
or automatic role grants. See [Parcel Customer Corrections](PARCEL_CUSTOMER_CORRECTIONS.md).

`GET /v1/shipments/parcels/:id/destination-options` and `PATCH /v1/shipments/parcels/:id/destination`
require `CanChangeParcelDestination` and authorize any parcel within the authenticated company
(no branch match). The web/desktop **Change Destination** action in Super Search uses the same
grant. No module gate or automatic role grant is added. See
[Parcel Operations](PARCEL_OPERATIONS.md#changing-a-parcel-destination-from-super-search).

`/settings/maintenance` and `/v1/maintenance/*` are restricted to the **System Admin role**, not
a grantable permission. Navigation and page guard use the role name; each API call rechecks the
active user and non-deleted role in the database and scopes operations/history to that company.
The same restriction applies to all ten booking-code maintenance operations, including name
backfill, receiving-workflow/location repair, reversal/payment/balance repairs and search/delivery-fee inspections. Execution requires
a fresh preview and the operation-specific confirmation. There is no additional module gate or
mobile-native page. See [System maintenance](SYSTEM_MAINTENANCE.md).

Sticker payment verification (`GET /v1/shipments/parcels/sticker-payment`) accepts any existing
booking-create, self-service-complete, sender-payment, receiver-payment, consignment-read,
outgoing-parcel-read, or parcel-read permission. It additionally requires the `sticker_print` module
and authenticated company/source-or-destination scope (company-wide parcel readers/head office
may verify other branches in the same company). No new permission is granted automatically.
See [API scope and rejection rules](api/IDENTITY_AND_OPERATIONS.md#sticker-payment-verification).

Last generated: 2026-11-13

`/customer-messages` requires `CanReadCustomerMessages`; handling changes additionally
require `CanManageCustomerMessages`. The backend derives company scope from the
authenticated user. Internal ticket permissions grant no inbox access. See
[Customer website messages](CUSTOMER_WEBSITE_MESSAGES.md).

Source of truth: `src/shared/permissions/constants.ts` (`RoutePermissionOverrides`).

`GET /v1/payments/receiver-otp/session` accepts `CanCreateReceiverPayments` or
`CanCompleteOfficePickup` and checks the authenticated company and destination branch.

`/v1/payments/office-pickup-batch-handover` and its OTP and confirm routes require
`CanCompleteOfficePickup`. The corresponding `receiver-cashier-batch-handover` routes require
`CanCreateReceiverPayments`. Both require an assigned destination branch. Receiver Cashier
batch send and confirmation also require an active cashier session.

The batch `/signature/request`, `/:id/signature` and `/:id/signature/cancel` endpoints use the
same workflow permission and additionally scope the OTP session to its initiating staff member.
`GET /v1/payments/batch-handover-signatures` accepts either grant and shows only the permitted
workflow at the authenticated company/branch. The matching `POST /:id/signature` additionally
requires the mobile client header and a current request ID. Office-pickup staff can open mobile
Receiver Signatures to sign those batches. Single-parcel cashier signature routes retain
`CanCreateReceiverPayments`. See [batch signatures](RECEIVER_CASHIER_SIGNATURES.md#batch-handover).

`/parcels/otp-approvals` and `GET /v1/shipments/parcels/otp-approval-queue` require
`CanAuthorizePickupWithoutOtp` with no additional module gate. The queue and
`POST /v1/shipments/parcels/:id/otp-authorization` check the current grant for active
staff at the destination branch or head office in the parcel’s company.
`GET /v1/shipments/parcels/:id/otp-authorization` requires `CanCreateReceiverPayments`
for Receiver Cashier or `CanCompleteOfficePickup` for Waiting for Pickup, and uses
the authenticated company and destination branch. No role receives the approval grant by default.

Mobile `/(app)/office-pickup` (native screen `OfficePickup`), its sidebar item and Operations Hub card require
`CanCompleteOfficePickup`, matching web/desktop `/parcels/waiting-pickup`. Helper API reads
still require parcel/customer/user permissions; new cards and new second receivers require
customer-update and customer-create grants respectively. The signed confirmation endpoint
requires `CanCompleteOfficePickup` and checks authenticated company and destination branch.
See [Mobile Office Pickup](MOBILE_OFFICE_PICKUP.md#api-and-permission-dependencies).

Saved call outcome notification resends use
`POST /v1/notification-hub/events/parcel-status-call/resend`: authentication, the
`notification_hub` module, and either `CanSendCallCenterNotifications` or
`CanReadCallCenterParcelStatus` are required. The server additionally checks authenticated
company/destination branch, the current caller assignment, and a matching saved call outcome.
The `/parcels/status` page permission is unchanged; no retry or parcel-update grant is added.

Charge-agent selectors use existing workflow permissions: booking options at
`GET /shipments/bookings/charge-agent-options` require `CanCreateBookingWithParcels`; self-service
options at `GET /self-service/charge-agent-options` require `CanCompleteSelfServiceBookings`.
Both are authenticated and company/source-branch scoped. No user-administration permission or
new page permission is required. See [Parcel Operations](PARCEL_OPERATIONS.md#agent-who-charged-the-parcel).

The matrix is split by domain so each reference remains readable:

Parcel information edits use a dedicated endpoint with authenticated company/destination-branch
scope, extended to the source branch for actors with `CanUpdateParcels`. A receiver correction requires both a supported parcel workflow permission and
`CanUpdateCustomers`; customer management permission alone cannot rewrite a parcel name.
Details-only edits retain the workflow permission without a customer-update grant. See
[Operations endpoint permissions](permissions/ROUTE_PERMISSION_OPERATIONS.md#parcel-information-edits).

- [Operations and people](permissions/ROUTE_PERMISSION_OPERATIONS.md)
- [Platform and finance](permissions/ROUTE_PERMISSION_PLATFORM_FINANCE.md)
- [Supply chain and fleet](permissions/ROUTE_PERMISSION_SUPPLY_FLEET.md)
- [Reports](permissions/ROUTE_PERMISSION_REPORTS.md)

Each listed route is guarded by its exact override permission. Routes without an exact override use the application's shared path-access resolution and server endpoint authorization. Navigation visibility is not authorization: the server must still enforce permission, module, company, branch, and domain-assignment rules.

`/settings/devices` (Device Approvals, under Platform Configuration) requires
`CanApproveRegisteredDevices`; path access also admits `CanUpdateUsers` so the page can apply the
temporary head-office fallback, which the page and API enforce. It does not require the
`device_verification` module, so devices can be approved before verification is enabled. `/users/devices` redirects to `/settings/devices`.
The local Wacom pad test uses the same page permission.
See [Native Device Registration](DEVICE_REGISTRATION.md).

`/settings/whatsapp` (WhatsApp Settings) requires `CanReadCompanyProfile` and the
`whatsapp_messaging` module (route-module mapped, so the sidebar hides it when the module is off).
Saving the provider or templates additionally needs `CanManageNotificationProviders` /
`CanManageNotificationTemplates` (or `CanManageCompanyModules`) on the server.
`/settings/whatsapp/spend` (WhatsApp Spend) requires `CanViewWhatsAppSpend` and the same module.
The API also accepts `CanManageCompanyModules`; only that permission sees Meta's cost and margin
and can change billing prices.

See [WhatsApp Messaging](WHATSAPP_MESSAGING.md).

Storage clearance history at `/parcels/storage-clearances` also accepts request, approve, or
execute clearance permission through shared path-access resolution. Action pages keep their own
exact permission. This permits workflow participants to follow returned requests and history
without a separate read grant; the API enforces the same scoped read access. See
[Storage clearance](PARCEL_OPERATIONS.md#storage-fee-clearance-reconciliation).

`/parcels/shelf-pickup-reassignment` requires `CanUpdateParcelShelfPicker` independently of
`CanReadShelfPickerUpdate`. The server derives company/branch scope and validates active
replacement staff. Web and desktop provide the dedicated page; mobile has no equivalent screen.
See [Shelf pickup reassignment](PARCEL_OPERATIONS.md#shelf-pickup-reassignment).

Mobile routes use the same exact permission constants but have their own native route names and UI guards. The current mapping for self-service completion, call-center follow-up, receiving discrepancies, delivery-change review, and customer lookup is maintained in [Mobile Frontline Workflows](MOBILE_FRONTLINE_WORKFLOWS.md). Server authorization remains authoritative for every mobile request.

Mobile Assigned Deliveries uses `CanCompleteDoorstepDelivery` to add a missing second receiver via
`PUT /deliveries/dd/:parcelId/second-receiver`. The API limits additions to the authenticated
rider's own dispatched doorstep parcel at the same company. The existing cashier route handles
replacement under `CanManageParcelSecondReceiver`.

`CanReadCallCenterParcelStatus` permits viewing and recording assigned calls through the call-center
contact endpoint. It does not grant generic parcel editing. The same permission covers confirmed bulk outcomes.
The doorstep mark-called endpoint is retired.

When `RoutePermissionOverrides` changes, regenerate every table and update the generation date in the same change.

The shared delivery fee editor on Rider Returns and Delivery Cashier uses
`GET/PATCH /deliveries/dd/:parcelId/fee`. It accepts `CanDispatchForDelivery`,
`CanMarkDoorstepCalled`, or `CanCompleteDoorstepDelivery`, plus active non-rider account,
company and destination-branch checks. Riders retain the reviewed change-request workflow.
No page permission override changes. See [Editing delivery fees](PARCEL_OPERATIONS.md#editing-delivery-fees-and-manually-repairing-cleared-fees).

The shared staff pickup action `POST /deliveries/dd/:parcelId/return-to-pickup` checks the
current locked parcel state: `CanMarkDoorstepCalled` for Home Delivery Requested,
`CanDispatchForDelivery` for Address Collected/Returned to Office, or
`CanCompleteDoorstepDelivery` for Rider Given Parcel to Customer. It derives company and
destination-branch scope from authentication and rejects rider/inactive accounts. No page
permission overrides change. The legacy `returned-to-pickup` endpoint retains its dispatch
permission and completed-return-only constraint. See
[Returning home delivery parcels to main-office pickup](PARCEL_OPERATIONS.md#returning-home-delivery-parcels-to-main-office-pickup).

Self-service **View / Edit** permits inspection with `CanReadSelfServiceBookings`;
`PATCH /self-service/drafts/:id/customers` (legacy contacts-only) and the full web/mobile edit
`PATCH /self-service/drafts/:id` require `CanCompleteSelfServiceBookings`.
`GET /self-service/drafts/expired` requires `CanReadSelfServiceBookings`;
`POST /self-service/drafts/:id/reopen` requires `CanCompleteSelfServiceBookings` (own branch only).
Saved matching customer profile changes additionally require `CanUpdateCustomers`.
Edits are company/branch scoped and reject another officer's claim or a stale draft.
No page override changes. Location capability controls retain the existing location
create/update/read permissions. Receiving quota exemptions do not bypass any route guard.

Arrival confirmation through `POST /shipments/parcels/:id/mark-received` or the legacy
status-3 `PATCH /shipments/parcels/:id` requires `CanReadParcelIncoming` or `CanReadParcelScan`;
generic parcel-edit or call-center permissions alone do not grant arrival access. The receiver is
the authenticated user at the parcel's destination branch/company, not a supplied `receivedBy`.
Only undeleted/unconfirmed, unreceived In Transit parcels are eligible. Bulk receiving keeps
`CanReadParcelIncoming`; consignment receiving retains its existing permission with the same
parcel state/location guards. See [Arrival consistency](PARCEL_OPERATIONS.md#pickup-location-and-arrival-consistency).

**Other Customer Booking** at `/parcels/create-other` and its mobile counterpart require
`CanCreateBookingWithParcels`. The sender lookup and booking API use the same permission and
company scope. Head office users cannot book. Sender registration stays under Customer
Management permissions.

**Locations → Booking prefix** uses `CanCreateLocations` or `CanUpdateLocations` for suggestions.
Saving follows the location create or update grant. Explicitly replacing a prefix after a branch
initial changes also requires `CanUpdateBranches`. See [booking references](BOOKING_REFERENCES.md).

**Locations → Edit location → Receiving offices** uses `CanUpdateLocations` to list, add,
rename or delete unused offices, scoped to the location's company. Receiving-office options and parcel office
reassignment require `CanReadParcelIncoming` or `CanReadParcelScan` and use the authenticated
company and destination branch, including corrections to an existing office on a delivered parcel.
The reassignment control is available through Super Search on web, desktop, and mobile.
Display in parcel search and details uses each screen's
existing read permission. See [Receiving offices](PARCEL_OPERATIONS.md#receiving-offices).

Delivery Cashier's upcoming handovers section uses `CanManageParcelSecondReceiver` for
`PUT/DELETE /shipments/parcels/:id/second-receiver`, scoped to the destination branch. The
editable states now include Address Collected and Dispatched until rider handover. Mobile rider
selection remains under `CanCompleteDoorstepDelivery`, without customer-create/manage rights.
See [Parcel Operations](PARCEL_OPERATIONS.md) for validation and stale-selection behavior.

Source-branch sender reassociation uses `GET /shipments/parcels/:id/sender-candidates` and
`POST /shipments/parcels/:id/correct-sender`, requiring **both** `CanUpdateParcels` and
`CanUpdateCustomers`. Authentication determines company and sending branch. Only an active
existing customer matching the exact telephone can be selected; stale sender IDs and sender
credit history are rejected. The change is audited and does not merge customer profiles or
move payments. See [Parcel Operations](PARCEL_OPERATIONS.md) for the correction workflow.

Parcel analytics at `/reports/parcels/analytics` uses the parcel reports prefix rule
(`CanViewReportParcelsStatusSummary`). Both summary and drill-down APIs enforce that
permission plus authenticated company/branch scope. See
[Report permissions](permissions/ROUTE_PERMISSION_REPORTS.md#parcel-analytics).

The Personal module on `/analytics` reads `GET /v1/reports/personal-analytics`, which requires
`CanViewPersonalAnalytics` and only ever returns the signed-in user's own work. See
[Report permissions](permissions/ROUTE_PERMISSION_REPORTS.md#personal-analytics).

Parcel Tax Data Generation (`/accounting/tax-data`) resolves to `CanReadAccounting`
through the accounting read prefix and accounting module gate. API confirmation
additionally requires `CanConfirmParcelTaxData`; see
[platform/finance permissions](permissions/ROUTE_PERMISSION_PLATFORM_FINANCE.md#parcel-tax-data).

### Customer parcel debt settlement and credit charge editing

| Route                                                              | Permission / gate                                                                               |
| ------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| `GET /v1/customers?customerType=0\|1\|2\|3\|4\|5`                  | `CanReadCustomers`; authenticated company                                                       |
| `GET /v1/customers/:id/credit/parcels`                             | `CanReadCustomers`; authenticated company                                                       |
| `POST /v1/customers/:id/credit/payments`                           | `CanUpdateCustomers`; selected owned parcels and exact total                                    |
| `GET /v1/customer-wallet-credit/accounts/:customerId/open-parcels` | `CanCreateCustomerWalletCreditPayments`; `customer_wallet_credit` enabled                       |
| `POST /v1/customer-wallet-credit/accounts/:customerId/payments`    | `CanCreateCustomerWalletCreditPayments`; `customer_wallet_credit` enabled; exact selected total |

The CRM payment form and parcel charge action are hidden without their respective
mutation permissions. Finance staff use Finance → Customer Wallet & Credit Control
→ Create Payment; these operational permissions are separate from the System Admin
maintenance console. Amount-only payment calls and generic credit-charge edits are rejected.

### Zero-charge correction approval permissions

| Route / action                                                                                                       | Required permission                                        |
| -------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| Parcel Details → Request charge correction (zero charge only); `PATCH /v1/shipments/parcels/:id/credit-charge`       | `CanUpdateParcelCharge`                                    |
| `GET /v1/shipments/parcels/charge-corrections`                                                                       | Either `CanUpdateParcelCharge` or `CanApproveParcelCharge` |
| Parcel Charge Approvals page `/parcels/charge-approvals`; `POST /v1/shipments/parcels/charge-corrections/:id/review` | `CanApproveParcelCharge`                                   |

The requester cannot review their own request, even with both grants. Approval directly applies
the charge, CREDIT status and sender debt in one transaction; there is no execution permission.
`CanUpdateParcels`, reconciliation permissions and System Admin role name alone do not grant
these actions. Assign the new role grants explicitly. APIs verify live active users and current
role grants in the authenticated company; request bodies cannot supply a customer, person or actor.

### Exempt customers and receiving staff

| Route/action                                                                             | Permission and scope                                                                              |
| ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Create/edit Family, Friends, Director or Staff through Customer Management CRM endpoints | Existing `CanCreateCustomers` / `CanUpdateCustomers`; authenticated company                       |
| `GET /v1/shipments/bookings/receiving-staff-options?destinationId=...`                   | `CanCreateBookingWithParcels`; destination branch in authenticated company                        |
| `GET /v1/self-service/receiving-staff-options?destinationId=...`                         | `CanCompleteSelfServiceBookings`; destination branch in authenticated company                     |
| Booking/agent completion with `relatedStaffId`                                           | Existing booking/completion permission; active destination-branch HR employee; only Staff parcels |

No extra booking approval is introduced. Employee lookup does not require HR directory or user
management permissions and exposes only employee ID/name/number. Exemption cannot be removed
through charge correction or payment permissions. See [current rules](CUSTOMER_CHARGE_EXEMPTIONS.md).

## Frontline parcel changes

| Operation                                                              | Permission and scope                                                                         |
| ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Release self-service draft                                             | `CanCompleteSelfServiceBookings`, current claim holder at the originating branch             |
| Enable pickup queue at a location                                      | `CanCreateLocations` or `CanUpdateLocations`                                                 |
| Issue, hold or resume a pickup queue ticket                            | `CanCreatePickupQueue`, authenticated parcel destination branch                              |
| Update a shelf picker from mobile Shelf Picker Update or a queue board | `CanUpdateParcelShelfPicker`                                                                 |
| Look up or set a second receiver                                       | `CanManageParcelSecondReceiver`, authenticated parcel destination branch                     |
| Print a return sticker                                                 | `CanReadParcels`, `sticker_print` enabled, authenticated parcel source or destination branch |
| Request or verify a rider delivery OTP                                 | `CanCompleteDoorstepDelivery`, assigned rider for the dispatched parcel                      |

Receiver cashier delegation and its report require `CanCreateReceiverPayments`. Assignment is
limited to active Receiver or Full cashiers. Delegated handover confirmation is desktop-only, and
the server verifies the delegation mode and original cashier's session.

## Shift sales and branch stock

| UI routes                                                               | GET routes including each /options child    | Required permission                     |
| ----------------------------------------------------------------------- | ------------------------------------------- | --------------------------------------- |
| `/reports/statistics/shift-sales`, `/reports/cashier/shift-sales`       | `/v1/reports/shift-sales`                   | `CanViewReportCashierShifts`            |
| `/reports/statistics/in-transit-in`, `/reports/parcels/in-transit-in`   | `/v1/reports/in-transit-in` and `/options`  | `CanViewReportParcelsInTransitIncoming` |
| `/reports/statistics/in-transit-out`, `/reports/parcels/in-transit-out` | `/v1/reports/in-transit-out` and `/options` | `CanViewReportParcelsInTransitOutgoing` |
| `/reports/parcels/branch-stock-by-status`                               | `/v1/reports/branch-stock` and its options  | `CanViewReportParcelsRegister`          |
| `/reports/statistics/branch-stock`, `/reports/parcels/branch-stock`     | `/v1/reports/branch-stock`                  | `CanViewReportParcelsRegister`          |

Head office may choose branches in its company. Other users stay in their active branch.
Cashiers without `CanReadAccounting` can see only their shifts. Accounts confirmations
require the additional `CanReadAccounting` grant and enabled `accounting` module. The shift
report remains available without confirmation data. See [Reporting](REPORTING_MODULE.md#shift-sales-and-branch-stock).

## Report catalog

Each `/reports/<area>/<report>` catalog route and its endpoint `GET /v1/reports/catalog/<key>`
require the same `CanViewReport…` permission (the route's entry in `RoutePermissionOverrides`);
a test checks that every route and endpoint pair agree. HR, attendance and leave reports also
need the `hr` module, payroll reports and Payroll Cost by Branch the `payroll` module, and the
cash, expense, branch revenue and branch expense reports the `accounting` module. Head office may
choose a branch; other users see only their own branch. `/reports/attendance/checkin-checkout`
redirects to `/reports/attendance/daily` (`CanViewReportAttendanceDaily`). The full list is in
[Report Catalog](REPORT_CATALOG.md).

## Merge customers for future bookings

`/customers/booking-merge` and the lookup and save routes under
`/v1/customers/booking-merges` require `CanMergeCustomers`. The server derives the
company from the user's session. No separate module gate or native mobile administration
screen applies. Existing permissions for parcel booking, pickup and customer history
continue to apply. See [Customer and CRM](CRM_SYSTEM.md#merge-an-individual-into-a-business-for-future-bookings).
