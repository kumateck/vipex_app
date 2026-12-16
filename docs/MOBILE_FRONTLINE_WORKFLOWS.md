# Mobile Frontline Workflows

Mobile parcel cards show [handover notes](PARCEL_HANDOVER_NOTES.md) in Super Search,
receiving, call center, pickup queues, Waiting for Pickup and Receiver Signatures. Operations also
has permission-gated Call Center Assignment, Shelf Picker Update and Receiver Cashier queue lookups for note review. Call Center Assignment also assigns parcels to staff with `CanAssignCallCenterParcels`; see [Parcel Operations](PARCEL_OPERATIONS.md#recording-individual-call-attempts).

Last audited: 2026-09-21

## Scope

The mobile client implements task-focused workflows that reuse the same authenticated APIs, permission keys, company scope, branch scope, and server validation as web and desktop:

- self-service booking completion
- call-center follow-up and doorstep address collection
- receiving discrepancies with photo evidence
- supervisor delivery-change review
- customer lookup and limited contact editing
- settled office pickup with collection OTP, receiver cards and scan/search lookup

The implementation lives under `apps/mobile/src/features`. Route files under `apps/mobile/app/(app)` are one-line feature exports. Navigation entry points are shown only when the corresponding screen permission is present, and every destination screen independently checks access before loading protected data.

Each Operations workflow card opens its registered native screen. The shared mobile link adapter passes the original route path directly to the navigation service. It must not parse the path into a native screen name and then parse that screen name again, because unknown paths intentionally fall back to the Dashboard.

## Permission Matrix

| Workflow                | Read/entry permission                                      | Mutation permission                                                                                                                                                                       |
| ----------------------- | ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Self-service drafts     | `CanReadSelfServiceBookings`                               | Claim and complete: `CanCompleteSelfServiceBookings`                                                                                                                                      |
| Call-center follow-up   | `CanReadCallCenterParcelStatus` or `CanMarkDoorstepCalled` | Record call: `CanReadCallCenterParcelStatus`; save address/fee: `CanMarkDoorstepCalled`                                                                                                   |
| Receiving discrepancies | `CanReadParcelIncoming`                                    | The current server discrepancy endpoints use `CanReadParcelIncoming` for create/list/resolve; photo upload requires authentication and is linked to the authorized discrepancy.           |
| Delivery-change review  | `CanMarkDoorstepCalled`                                    | Approve/reject: `CanMarkDoorstepCalled`, plus server branch matching.                                                                                                                     |
| Customer directory      | `CanReadCustomers`                                         | Limited contact update: `CanUpdateCustomers`                                                                                                                                              |
| Parcel creation         | `CanCreateBookingWithParcels` for minimal telephone lookup | New customer creation: `CanCreateCustomers`; booking submission: `CanCreateBookingWithParcels`                                                                                            |
| Waiting for Pickup      | `CanCompleteOfficePickup`                                  | Same grant for collection OTP and signed confirmation; helper reads need parcel/customer/user reads, new cards need `CanUpdateCustomers`, new second receivers need `CanCreateCustomers`. |

Read access never substitutes for a separate mutation permission. The server remains authoritative when a cached screen or stale session attempts an action.

## Waiting for Pickup

Operations → Waiting for Pickup mirrors the web settled-parcel handover. It searches/scans
Awaiting Pickup parcels without collection due, applies branch queue/OTP settings, records
the shelf picker and optional ID cards, verifies the main receiver's collection OTP and
marks Delivered by Office. SMS is the default; configured WhatsApp is optional. A second
receiver may collect. The selected collector signs on the same drawing pad used for rider
handover. Request home delivery uses the existing status PATCH.
See [Mobile Office Pickup](MOBILE_OFFICE_PICKUP.md) for payloads, helper permissions,
failure recovery, first-20-result limitation and platform differences. Receiver payment
collection and receipt printing are not part of this mobile screen.

Mobile parcel results show the pickup location and its current receiving office when available.
This includes Super Search, Waiting for Pickup, Shelf Picker Update, Receiver Cashier and its
signature queue, pickup queues, and assigned calls and the Call Outcome dialog. To correct an
assignment, open the parcel in **Super Search → Parcel Details → Overview** and select
**Save office**. The same destination-branch permissions and office eligibility apply on
mobile and web. See [Receiving offices](PARCEL_OPERATIONS.md#receiving-offices).

## Rider Third-party Handover

The delivery cashier adds or changes the parcel's second receiver on web/desktop under Delivery
Cashier → Upcoming handovers, using `CanManageParcelSecondReceiver`. The parcel must be at that
cashier's destination branch and Address Collected or Dispatched. In mobile **Assigned Deliveries →
Confirm handover**, the assigned rider can select a saved second receiver or use **Add second
receiver** when the parcel has no second contact. Enter the person's full name and 10-digit
primary mobile number. Saving selects the second receiver immediately. If the branch requires
OTP, send and verify a code for that receiver, then capture their signature. The previous
signature is cleared and the rider's collection amounts stay in the form. Saving alone sends no
OTP and leaves the parcel dispatched, even if the rider closes the sheet.

Rider addition and selection require `CanCompleteDoorstepDelivery`. The app reuses an active
same-company customer whose primary number matches, keeping their saved name. Invalid contact
details stay in the form for correction. The server rejects a changed assignment, an ineligible
delivery or a competing second receiver. If the contact was added or changed elsewhere, close
the sheet, refresh Assigned Deliveries and select the saved receiver. To replace an existing
second receiver, use Delivery Cashier. The server audits the addition and the final recipient.
The linked second receiver stays on the parcel when the main receiver collects.

### Rider receiver OTP follows the branch pickup OTP setting

Doorstep handover uses the parcel destination branch's `requirePickupOtp`, the same setting as
office pickup. `GET /deliveries/dd/rider/:riderUserId` returns it per row as `requirePickupOtp`.

- **Enabled (default):** the rider sends and verifies the receiver OTP. The signature pad
  appears only after verification. The server rejects a handover without a verified token
  with 400 (`Verify the receiver OTP before handover`). Mobile, web, and desktop riders can
  request a code for the second receiver immediately after requesting one for the main receiver.
  Each code expires after 10 minutes. Verification for the selected receiver then lasts three
  hours and can be restored when the same rider reopens the handover. The mobile countdown shows
  the remaining time to sign and confirm. After expiry, send and verify a fresh code and capture
  a new signature. The server rejects an expired token with 409. Successful handover expires
  both rider OTP sessions for the parcel.
- **Disabled:** mobile and web show "Receiver OTP is disabled for this branch", hide the
  OTP fields and show the signature pad straight away. The server skips OTP checks and
  ignores any token sent. **The signature is still required** (400 when blank), as in office pickup.

The server reads the setting inside the handover transaction, so a change takes effect on the
next confirmation. A rider whose list predates the change gets a 400 if OTP was just turned
on and should refresh. A missing value from an older server is treated as OTP required.

## Parcel Creation and Customer Reuse

The mobile parcel creation form automatically searches for the sender and recipient when a
ten-digit telephone is entered. It checks primary and optional secondary telephones, shows matching
customer names, and selects a single match. Staff choose a match when a number is shared by more
than one active customer. An unmatched number allows a new name and optional second number.
Submitting checks both numbers again: an existing customer ID is attached to the booking and
parcel instead of creating a duplicate; a new customer is created only when neither number
matches. A duplicate created concurrently is resolved by repeating the lookup. Different
customers matched by the two numbers require staff to correct the entry. Lookup errors prevent
submission rather than silently attempting customer creation. Self-service draft completion already
uses server-side resolve-or-create and has no editable customer telephone fields on mobile.

The booking lookup endpoint requires `CanCreateBookingWithParcels`, scopes results to the signed-in
company, and returns only customer ID, name, and telephone fields. The general customer directory
continues to require `CanReadCustomers`. QA: create parcels with new and existing sender/recipient
numbers; match a secondary number; use the same customer for both roles; submit before automatic
lookup finishes; test concurrent duplicate creation, two numbers owned by different customers,
lookup failure, and a booking creator without customer-directory permission.

Every mobile parcel creation form includes an optional CS switch: **Call Sender before deliver to
Receiver**. The selected value is saved with the parcel and appears as `CS` on the mobile printed
sticker while receiver name and telephone remain visible. Resetting the form clears the switch.
QA: create with CS on and off, including the receiver-paid print path and sticker retry.

Staff parcel cards and details show **CS · Call sender** for a flagged parcel. Check it in Super
Search, receiving checklists, Waiting for Pickup, handover and signature requests, call-center
work, and rider assignments and history. A mixed batch shows the badge on each flagged parcel.

For fully receiver-paid bookings, staff may tick **Complete & print sticker**. A sender or full
cashier must have an active session, or must have assigned the staff member to that active session
from web session controls or the mobile cashier dashboard. The server completes the parcel in the
cashier session; the phone then opens its native print dialog for the sticker. The printer must be
available through the phone's print service. If printing fails, the booking remains complete and
the screen offers a sticker retry without resubmitting it. Unticked bookings remain queued for
Sender Cashier Payments. The parcel's processed-by user is the cashier who owns the session;
created-by and the audit retain the staff member who entered the booking. Sender-paid bookings
cannot use this option.

Selected sender and receiver customers now have a pencil icon when the staff member holds
`CanUpdateCustomers`. Tap it to open a name popup, edit the name and save before processing.
The primary/secondary numbers and customer ID are read-only for this action. The selected match
and form name refresh after a successful `PATCH /customers/:id`; choosing the same customer for
both roles refreshes both names. Failure retains the popup and values. Existing parcel snapshots
are not renamed; the upcoming booking captures the saved name. A missing update grant hides the
icon. Correcting an already processed parcel's wrong sender identity is a separate source-branch
web/desktop action, documented in [Parcel Operations](PARCEL_OPERATIONS.md).

### Charge Agent and Receiving Location Selection

Mobile parcel creation displays **Agent who charged the parcel (required)** immediately after
**Charge (GHS)**. This selector already records `chargeAgentUserId`; its placement and label
now make the required step explicit. It lists active staff at the authenticated source branch,
permits a different staff member from the creator and blocks submission on an empty/invalid
selection or unavailable agent list. The backend validates supplied agents; older omitted
values retain the documented NULL compatibility behavior. Charge assignment creates no payment.

Destination pickup options use `GET /locations/options?canReceive=true`. Sending-only/disabled
receiving locations are omitted. Server booking validation also rejects non-receiving destination
locations and non-sending assigned sources. Migration `0082_location_service_capabilities` is
required before deploying these queries; existing locations default to both services.

Mobile booking requires a valid pickup location on every submission. It selects a sole receiving
location automatically and requires a selection when several exist. Loading, failed lookups and
empty location lists block submission; failed lookups offer retry. Changing destinations hides the
previous destination's options. The backend also resolves omitted locations for old clients or
rejects ambiguous/non-receiving choices, so a location-scoped calling queue does not lose new
parcels with an otherwise determinable destination location.

**Confirm Arrived** is enabled only for unreceived In Transit parcels and calls the dedicated
mark-received endpoint. It saves receipt time, authenticated receiving user and validated location
together. The backend applies the same checks to old status-only mobile PATCH requests. Repeated,
Awaiting Pickup, called pickup and delivered scans cannot move the parcel back to Arrived, even
when a historical receipt timestamp is missing. Company/branch and receiving permissions are
checked server-side. Backend deployment protects old mobile clients; the disabled button and POST
transport require the updated mobile bundle. Historical records are repaired separately through
[Maintenance Scripts](SYSTEM_MAINTENANCE.md#receiving-workflow-repair).

In mobile self-service completion, the **Pickup location** selector appears beside the charge and
lists active receiving locations for the draft's destination branch. It starts with the draft's
location when still valid, otherwise a sole available option. With several locations, staff must
choose one. The draft editor also requires a pickup location and does not offer an optional clear.
Location lookup failure or an
empty receiving-location list blocks completion. The public self-service form offers only the
first receiving location; staff can choose another receiving location when completing the draft.

### Scan-to-Receive Request Quotas

Authenticated receiving traffic is exempt from the shared backend request quota. This covers
in-transit parcel searches, parcel details, receiving/closing consignments, mark-received
endpoints and legacy mobile `PATCH /shipments/parcels/:id` arrival-status confirmation. The same
shared endpoints benefit web and desktop receiving. Invalid/unsigned tokens, public traffic,
unrelated searches and other parcel status updates keep their quotas. Endpoint authentication,
receiving permissions, branch checks and duplicate/in-flight scan protections remain enforced.
No per-hour/day parcel scan maximum is added on mobile. Network and validation failures still
show the existing retry/error states.

QA: scan/search/confirm more than the configured quota at one branch, including consignment
receiving; verify no HTTP 429 from the shared limiter. Check unrelated status updates and
unsigned/public traffic still receive 429 above their quota. Verify a repeated camera event
still cannot submit the same in-flight scan twice. Cover source/destination service flags and
required charge-agent selection, lookup failure/retry, and create-form reset.
Coverage: `receiving-rate-limit.spec.ts`, existing `rate-limit.spec.ts` and charge-agent tests.

## Self-Service Completion

Mobile exposes **Self-Service Bookings** directly in the navigation drawer and in the Operations Hub
when the user has `CanReadSelfServiceBookings`. It lists active drafts for the authenticated branch.
Staff can inspect sender, receiver, declared contents, declared value, submission time, expiry, and
claim status. A search field filters the list by sender or receiver name or phone (spaces and
dashes ignored).

An authorized completing agent can:

1. Open an available draft; mobile claims it before displaying the completion form, matching the web
   workflow and preventing another agent from completing it concurrently.
2. Optionally tap **Edit booking details** to correct everything the customer entered: sender and
   receiver contacts, destination branch and pickup location, contents and declared value. Saving
   calls `PATCH /self-service/drafts/:id` and keeps the completion entries already made.
3. Confirm parcel details and the authoritative charge.
   The officer turns on the CS switch when the sender asked to be called before handover. It starts
   off for new drafts because customers no longer choose CS on the public form.
4. Select sender, receiver, or split payment responsibility.
5. Enter the sender portion for a split payment.
6. Complete the draft through `POST /self-service/drafts/:id/complete`.

Mobile currently submits `PAY_NOW` settlement. Credit completion remains available on desktop until the mobile flow includes customer credit eligibility, credit-limit presentation, and cashier-session parity. The server rejects concurrent claims, expired drafts, invalid destinations, invalid charges, and unavailable payment/session combinations.

Users with read permission but without `CanCompleteSelfServiceBookings` can inspect drafts without
claiming them. A failed claim keeps the user on the queue and shows the server error; it must not open
an editable completion form.

## Call-Center Assigned Calls and Address Collection

The Call Center Follow-up screen has two permission-aware queues:

- **Assigned calls** is available with `CanReadCallCenterParcelStatus`. It uses `GET /shipments/parcels/call-center/assigned`, scoped by company, destination branch, the caller’s assigned location when applicable, and caller ID. Open calls and follow-ups remain visible until the caller records a closing outcome or the parcel is delivered. Enable **Include saved outcomes** to review closed calls. Completed deliveries are excluded.
- **Delivery addresses** is available with `CanMarkDoorstepCalled`. It uses `GET /shipments/parcels/call-center/address-collection`, scoped by the server to the authenticated company and branch and to Home Delivery Requested parcels.

When both permissions are present, mobile shows a native queue switch and defaults to Assigned calls. Users with only one permission see only the permitted workflow. Both queues support search by booking, tracking, receiver, or telephone data.

An assigned parcel card shows the latest call result and customer response when recorded. **Call
receiver** and **Call sender** open the phone app. Return to the parcel and tap **Called** to
record one of these results:

- **Missed** or **Unavailable** requires **Send arrival SMS and keep for follow-up** or
  **Keep for follow-up**. Both preserve the parcel’s status and leave the call open. The
  card’s **Send arrival SMS** action sends later or retries the saved attempt.
- **Picked up** requires a response note and a preference. **Office pickup** sets Awaiting
  Pickup and can add a second receiver with a name and ten-digit telephone. **Home delivery**
  sets Home Delivery Requested. Both close the call. **Keep for follow-up** leaves the
  parcel and call open. **Send SMS (optional)** starts off for picked-up calls.
  After address collection or dispatch, staff can keep following up
  or close an answered call without changing the delivery status.
- SMS dispatch failures are shown after saving and the call stays in Assigned calls. A
  later SMS send uses the saved attempt and does not record another call.
- For **Bulk call outcome**, select parcels with the same result and next action and confirm
  that every selected customer was called. The same note applies to all selected parcels. When
  SMS is selected, the dialog shows how many messages may be sent before saving.
- In **Delivery addresses**, calling opens the dialer. Staff with `CanMarkDoorstepCalled`
  save a confirmed address and delivery fee through `/deliveries/dd/:parcelId/address-collected`.
  The retired doorstep mark-called endpoint returns 410 for authorized old clients.

Address validation requires at least three characters. Delivery fees must be numeric and non-negative. A successful save moves the parcel to Address Collected according to the server delivery service.

## Receiving Discrepancies and Photo Evidence

Mobile supports both discrepancy categories used by desktop:

- `record_not_physical`: an expected system parcel was not physically received; staff must search and select the parcel.
- `physical_missing_in_system`: a physical parcel was received without a matching system record; staff enter any visible booking or tracking identifier.

Notes and one captured camera photo are required by the mobile form. The server first creates the discrepancy, then the client uploads the image through `POST /shipments/parcels/discrepancies/:id/evidence`. The endpoint verifies `CanReadParcelIncoming`, company ownership of the discrepancy, and then stores the file through the shared upload subsystem using:

- model type: `parcel-discrepancy-evidence`
- model ID: the created discrepancy ID

This links evidence through the existing upload model without duplicating image storage. If discrepancy creation succeeds but photo upload fails, mobile explicitly reports partial success and keeps an in-session Retry photo upload action tied to the created discrepancy. The discrepancy must not be submitted again merely to retry the photo. If the app is closed before retry succeeds, evidence must be attached to the existing discrepancy through operational recovery.

## Supervisor Delivery-Change Review

Mobile lists pending rider requests for the supervisor's branch. Each request shows:

- booking and tracking identity
- rider
- current address and delivery fee
- requested address and delivery fee
- rider reason and request time

The supervisor can approve or reject and optionally enter a review note. The server verifies branch scope, pending state, and concurrency. A second decision receives a conflict instead of replacing the first review.

## Customer Lookup and Limited Editing

Mobile can search the company customer directory by the server-supported text search and view customer identity and contact details. With `CanUpdateCustomers`, staff can update only:

- full name
- primary telephone
- secondary telephone
- email
- address

Credit eligibility, credit limit, customer type, identity verification, government logging, cards, statements, payments, and deletion are read-only or excluded from this mobile workflow. Those higher-risk fields remain in their permission-specific desktop workflows.

## Failure and Recovery

- `401`: refresh once when possible; otherwise clear the mobile session.
- `403`: show authorization denial and do not retry through a broader permission.
- Branch mismatch: preserve the server denial and do not broaden filters.
- Concurrent draft claim or review: reload the current list and show the conflict.
- Completion failure: keep the draft/form available; do not create a second draft.
- Discrepancy photo failure after record creation: report partial success and retain the discrepancy ID for evidence recovery.
- Telephone application unavailable: report that the call could not start; do not mark the call as recorded.
- Customer update failure: preserve the editable form values for correction and retry.

## QA Scenarios

- Granted, read-only, action-only where supported, and fully denied permission combinations for every workflow.
- Direct navigation with no permission performs no protected request.
- Self-service available, claimed, concurrent claim, expired, completed, split-payment, and server-validation cases.
- Self-service destination with multiple receiving locations: public customer gets only the first; staff can select another on web and mobile; receiving-disabled locations remain unavailable.
- Call-center agent with no assignments, assigned arrival/contacted/returned parcels, search, each outcome, missing phone, invalid second receiver, notification partial failure, and refresh after save.
- Call-center user with assigned-call-only permission, address-only permission, both permissions, invalid address, and invalid fee.
- Discrepancy selected-system-record, unmatched physical parcel, missing identity, missing notes, denied camera, capture failure, upload failure after create, and successful linked upload.
- Delivery review branch mismatch, already-reviewed conflict, approval, rejection, and optional note.
- Customer search with no results, read-only details, permitted contact update, duplicate telephone conflict, and company isolation.
- Android and iOS camera, telephone deep link, keyboard, scrolling, loading, and offline recovery checks.

## Exempt Customer Bookings

Family, Friends, Director and Staff customers qualify new parcels for full charge exemption when either the sender or receiver has that type. Transport, delivery, storage and every other charge remain zero. Only Staff parcels require an active destination-branch HR employee as Receiving staff. Updated web/desktop and mobile booking and self-service completion support the selection; stickers show EXEMPT and the preserved staff name while keeping the office contact number. Historical unclassified zero charges remain distinct. See [Customer charge exemptions](CUSTOMER_CHARGE_EXEMPTIONS.md) for current rules, permissions, failure cases, migration rollout and QA.
