# Mobile QA Smoke Checklist

Last updated: 2026-11-08

## Batch parcel handover

- Start **Hand over multiple parcels** on Desktop and verify the single batch OTP. Without
  pressing anything else, check the dialog shows "Waiting for one signature" and that the
  request appears on mobile within four seconds. **Sign here instead** must cancel it and show
  the local pad; **Request signature on mobile** must send it again. On Android and iOS, open
  Receiver Signatures and check
  that one request shows the entire selected list, including a match searched by its second
  parcel. Sign once, check the open Desktop dialog receives the preview, then confirm. Repeat
  in Waiting for Pickup and Receiver Cashier. Verify the capture operator and batch ID on
  every selected parcel and that a third unselected parcel remains available.
- Close and reopen the mobile screen before and after signing, retry a save, cancel/replace
  the desktop request while the mobile dialog is open, and expire the proof. Check that stale
  captures fail and completed, cancelled or expired requests leave the queue. Confirm that
  each workflow permission shows only its matching requests at the signed-in branch.

- On Android and iOS, open **Waiting for Pickup → Hand over multiple parcels**. Search a
  receiver with at least three settled parcels using their +233 number. Select two, send one
  OTP, verify it, sign once, and confirm. Verify both selected parcels and their queue tickets
  complete and the third parcel stays awaiting pickup.
- In **Operations Hub → Receiver Cashier**, repeat with parcels that have principal and storage
  amounts due. Verify the total and use an active cashier session to complete payment. Check
  the payment records and individual receipts on Desktop. Repeat on web and Desktop, including
  a Desktop Topaz capture.
- Try a wrong OTP, a blank signature, a changed selection, an expired OTP, and a parcel without
  today’s ticket at a queue-enabled branch. End a selected pickup ticket after OTP verification
  and verify all selected parcels retain their original status and payment records. Retry a
  completed batch and verify it records no duplicate payments.

## Waiting for Pickup

Run on Android in light/dark mode. These device scenarios are pending execution;
automated logic tests do not establish device or live provider success. See
[Mobile Office Pickup](MOBILE_OFFICE_PICKUP.md) for current behavior and API dependencies.

- With `CanCompleteOfficePickup`, tap **Waiting for Pickup** in the sidebar's **Operations**
  section and on the Operations Hub. Both must open the pickup screen. With parcel-read or
  queue permissions alone, both entries must be hidden and direct navigation must show the
  no-access screen. Check missing company/branch context.
- Load branch settings, then fail/retry the lookup. Do not allow handover using guessed
  disabled OTP settings. Verify helper-read denial reports details unavailable.
- With queues enabled, verify initial queued results, then search an unqueued parcel and
  confirm handover is blocked until a ticket exists. With queues disabled, require search.
  Confirm the active ticket number appears when enabled. Disable queues and refresh, then
  search for the same parcel and verify its queue number stays hidden.
  Leave an unserved ticket dated yesterday, then load Queue Management and Waiting for Pickup on
  the next day: yesterday's ticket must not appear or satisfy handover. Search the parcel, issue
  a new ticket, and verify the current-day number appears and handover requires that ticket.
  Leave Queue Management and Waiting for Pickup open through midnight Ghana time and verify old
  tickets clear and refresh to today's queue. Background and resume Android and verify both
  screens refresh. Open a prior-day parcel and verify its old code is hidden.
  Confirm status/company/destination scope and no principal/storage collection due.
- Search separately by booking code, tracking code, sender name/phone and receiver name/phone.
  Include secondary phone numbers and partial names, then verify the result shows both parties.
  Scan an actual parcel sticker with a current tracking URL, a bare code or a legacy `QR-`
  payload. Verify exact matching when another parcel has a similar code. Check unknown,
  ineligible and wrong-branch stickers, plus a booking with multiple parcels. Start a new
  search before an earlier one returns and verify the earlier result cannot replace it.
  Deny camera permission and use manual search.
  With more than 20 matches, narrow the search (there is no load-more control).
- Verify details-load failure/retry, existing parcel/queue picker assignment, active location
  staff choices and missing assigned location. Missing picker must block confirmation.
- Test no card, existing card and new card for each collector; invalid choices must make no
  writes. Test a linked second receiver and a new name/ten-digit phone; main collection
  retains a linked second receiver and clears second-card handover fields.
- Send/verify SMS to primary and secondary main-receiver numbers. With WhatsApp availability
  enabled/configured, select WhatsApp and verify delivery; unavailable/failed availability
  leaves SMS. Switching channel preserves a sent code; changing collector/phone clears it.
- Test wrong/incomplete/expired code, excessive attempts, provider failure, resend and
  consumed/expired verification token. No failed verification may complete delivery. OTP
  still targets the main receiver when the second receiver collects. Reopen with an active
  code and record the known first-send conflict/recovery limitation.
- With branch pickup OTP disabled, verify the warning and confirm that the collector must
  still sign. With OTP enabled, confirm that the main receiver’s verified token is required.
- Send a pickup OTP, close the parcel and open a different one. Return to the first parcel,
  check the phone/channel and countdown, and verify the original code without resending.
  Verify a newly sent code expires after 10 minutes and the expired code cannot confirm pickup.
- On Android and iOS, capture a finger signature for each collector. Try tapping without a
  stroke, clearing, cancelling and signing again. Change the collector or edit the new second
  receiver’s details after signing and verify confirmation is blocked until they sign again.
  Verify successful confirmation saves the signature under the correct receiver and records it
  in parcel history. An invalid signature or duplicate confirmation must leave the parcel,
  signature, queue and OTP in a consistent state. Change or remove a linked receiver from a
  second session after signing and confirm the original session must reopen and capture again.
- Fail new-card save, second-receiver resolution and final delivery independently. Later
  calls must stop; earlier saved cards/contacts may persist. After an ambiguous network
  failure, refresh/reopen before retrying to avoid duplicate writes. Check missing customer
  create/update permissions and the server's balance/reconciliation rejection messages.
- Confirm success shows Delivered by Office and removes the parcel from refreshed results;
  Request home delivery instead updates that status and closes the panel. Verify no
  receiver-payment or receipt-print action is offered by this screen.

## Self-service completion and stickers

- In a staging environment with new booking references enabled, retry the same regular booking
  after a simulated lost response while leaving the form open. Check that the same saved codes
  return and only one checkout reaches the parcel list.
- From Super Search, reprint a portrait parcel sticker. Verify the operator's name appears without
  a `Cashier:` prefix and the header still shows `DUPLICATE`, the issue time and the tracking QR.

- Open a claimed draft with contents filled. Parcel details must be blank and completion blocked
  until the officer enters operational details. Edit the customer contents without overwriting
  those details; open another draft and confirm the officer's form resets.
- Complete sender/receiver/split bookings. The completed panel must retain the saved booking and
  tracking codes and allow manual sticker printing with 1, 2 or 25 copies; reject blank, zero,
  fractional, negative and unsafe quantities. Verify destination, contacts, CS and officer details.
- Sender-only labels show PENDING rather than PAID. Receiver/split show the planned receiver due.
  Printing creates no payment and does not bypass the usual cashier processing.
- Cancel/fail native printing and retry without a second completion request. Fail usage logging
  and use Retry Print Log without another label. Fail destination loading and retry it in place.
  Verify physical 100 × 100 mm output with the branch’s Android/iOS print service and printer.
  Check the trim margins, full-width receiver panel, two enlarged phone numbers, and a full 255-character
  parcel description on two requested copies.

## Incoming receiver corrections

- In incoming receive-process, rename the receiver and save. The selected parcel and linked
  customer must show the corrected name after reload; another parcel for that customer retains
  its recorded name. Customer Management renames must preserve both parcel names.
- Change only the telephone after a Customer Management rename; neither the customer's newer
  name nor either recorded parcel name changes.
- Missing customer-update permission, invalid/duplicate phone, a changed receiver association,
  or a failed parcel write must leave the customer and parcel edit unsaved. Apply migration
  `0081` and deploy the new backend before testing the updated mobile build. See
  [Parcel Operations](PARCEL_OPERATIONS.md#correcting-a-receiver-from-a-parcel).

## Scope

- `apps/mobile` UX and permission guard behavior.
- Theme behavior (light/dark/system).
- Queue, Rider, Receive, Incoming Process, and frontline operations workflows.

## Pre-check

Before mobile sign-in, register the installation and obtain head-office approval. Confirm a
pending or revoked installation cannot use existing sessions. Full transition, cross-company,
and reinstall checks are in [Native Device Registration](DEVICE_REGISTRATION.md).

1. Login with a user that has all mobile-related permissions.
2. Login with a restricted user for each role path:
   - Queue-only user
   - Rider-only user
   - Receive-only user
   - Self-service read-only and completing users
   - Call-center call-only and address-collection users
   - Customer read-only and update users
3. Confirm API base is set to `https://testing.app.vipexparcel.com`.

## Appearance checks

1. Toggle appearance mode on home: `system`, `light`, `dark`.
2. Force OS dark mode and verify `system` tracks OS.
3. Confirm text contrast in:
   - Login password field
   - KPI cards
   - Empty state messages
   - Buttons and chip labels

## Permission checks

1. Queue screen:
   - No queue permission -> no-access page.
   - View-only queue permission -> can view boards/search but cannot issue ticket.
2. Rider screen:
   - No rider permission -> no-access page.
   - View rider + no complete delivery permission -> can view parcel details but action buttons disabled.
3. Receive screen:
   - No receive permission -> no-access page.
   - View-only receive + no update permission -> can scan/view but cannot mark arrival.
4. Receive process screen:
   - No receive permission -> no-access page.
   - No update permission -> edit and confirm-arrived disabled.
5. Frontline workflows:
   - Tap each of the five Operations cards and confirm its titled screen opens instead of Dashboard.
   - Self-service read permission does not enable claim or completion.
   - Call-status permission shows only the current user's branch-scoped assigned calls and does not enable address collection.
   - Address-collection permission does not record a call through the call-status endpoint.
   - Customer read permission does not enable contact editing.
   - Delivery review requires `CanMarkDoorstepCalled` and branch scope.
6. Dashboard identity:
   - IT Officer with rider read permissions remains on the standard Dashboard.
   - Only `userType = RIDER` receives Rider Dashboard and Rider tab presentation.
   - Missing or invalid `userType` falls back to the standard Dashboard.

## Interaction checks

1. Pull-to-refresh works on:
   - Queue
   - Rider
   - Receive
2. Per-action loading labels show correctly:
   - Queue ticket issue
   - Rider given/returned
   - Receive scan process
   - Receive process save/confirm
3. Haptics:
   - Success for successful actions
   - Warning for blocked/validation cases
   - Error for failures

## Status and skeleton checks

1. Status chips render and match status context:
   - In-transit/awaiting states as warning style
   - Arrived/delivered/paid as success style
2. Skeleton cards appear while loading lists on:
   - Queue boards and search results
   - Rider lists
   - Receive incoming list

## Functional smoke checks

1. Queue:
   - Search parcel
   - Open details
   - Issue ticket
   - Copy and share ticket
2. Rider:
   - Search parcel
   - Open details
   - On web/desktop Delivery Cashier, verify **Finalization** opens by default and only one queue
     is visible. Switch tabs by pointer and keyboard; verify search, pagination, finalization and
     Return to Pickup. Without `CanManageParcelSecondReceiver`, verify **Upcoming Handovers** is
     absent. Check tab labels and table scrolling on narrow and desktop widths.
   - In **Upcoming Handovers**, compare grouped reference, sender/main/second receiver names and
     both phones, details/content, delivery address, route, rider, fees, payments and dates with
     Super Search/parcel details. Check missing values, invalid dates, zero fees and long text;
     **View Details** must open the selected parcel. Finalization remains the first/default tab.
   - Cashier with `CanManageParcelSecondReceiver`: open Delivery Cashier → **Upcoming Handovers**
     on web/desktop, search an Address
     Collected/Dispatched booking; add, replace and remove a second receiver. Verify same-company
     phone reuse, ten-digit/name validation, main receiver rejection and destination-branch scope.
   - Refresh mobile Assigned Deliveries and confirm saved second name/phone appears. Select main
     or second; confirm switching clears the signature, and only the selected recipient signs.
   - After verifying the OTP (keyboard closes, sheet scrolls), sign on Android and iOS: ink must
     follow the finger inside the pad, including near the edges and after scrolling the sheet.
     A rider with no customer-create/manage permission can select but cannot enter a new contact.
   - With no second receiver, verify that choice is disabled and directs the rider to the cashier.
   - Replace/remove the contact after the rider opens confirmation: stale second selection must
     fail without changing status, collections or signature; refresh and try again. Verify a
     completed handover cannot be edited by the cashier and receiver selection appears in audit.
   - Mark given
   - Mark returned
3. Receive:
   - Install Android build `1.0.18` or later from a clean APK install and confirm a black-on-white
     parcel QR is detected while offline, proving the native ML Kit model is bundled.
   - Permanently deny camera permission, confirm **Open Camera Settings** appears, grant access in
     system settings, return to the app, and confirm the camera activates.
   - Open the screen and confirm the incoming count loads automatically and matches the server total for the user's branch.
   - Confirm the camera shows a clearly visible moving scan band with a solid center line and "Scanner active" status before detection.
   - After detection, confirm haptic feedback occurs and the camera is covered by the large **QR detected — Finding incoming parcel…** progress overlay until lookup completes.
   - Scan a current tracking-URL QR and a legacy production `QR-<tracking-code>` sticker.
   - Print a new portrait thermal sticker and verify its 22 mm compact `QR-<tracking-code>` payload
     scans from the physical label, not only from the on-screen preview. Repeat through browser and
     desktop printing at 100% scale with printer enhancement/smoothing disabled. Confirm no booking
     or tracking code is printed beneath the QR.
   - Confirm the scanner starts on the neutral back lens, pinch-to-zoom works, and the Light toggle
     appears only when the device has a torch.
   - Scan a compliant black-on-white print under normal and dim light. Verify blue/dark stock is
     handled with a white 30 mm overlay label or manual search, not accepted as production stock.
   - Cover the QR or introduce glare, then use the scanner card's **Camera not reading?** booking/tracking-code fallback with the code printed beneath the QR. Confirm it opens the same branch-scoped parcel review flow.
   - Repeat scan → parcel review → **Back To Incoming List** at least three times; every return must show a live camera preview without refresh, a dark preview, or `session/invalid-output-configuration`.
   - Force or simulate a camera-session error and confirm the native error message and in-screen **Restart Camera** recovery appear instead of a console error or unexplained dark preview.
   - In both scan-to-receive and consignment receiving, scan while lookup is pending and confirm the
     camera pauses, then resumes and accepts the next scan.
   - Confirm an unreadable, wrong-branch, or non-in-transit QR does not open an unrelated parcel.
   - Search incoming
   - Open receive-process screen
4. Receive process:
   - Edit fields
   - Save edits
   - Confirm arrived
   - After confirming an arrived parcel from both scan and manual search, return to the receive screen with a cleared flow ready for the next parcel.
   - Tap **Back To Incoming List** after opening a parcel from scanning, manual search, and a direct route; each case must open the native parcel scanner screen, never the desktop incoming page.
5. Self-service:
   - With `CanReadSelfServiceBookings`, confirm Self-Service Bookings appears in both the drawer and
     Operations Hub; without it, confirm both entry points are hidden and direct access is denied.
   - List drafts and confirm each card shows sender, receiver, declared value, submission time,
     expiry, and claim status.
   - With completion permission, open an available draft and confirm it is claimed before the
     completion form appears; with read-only permission, confirm opening does not claim it.
   - Search by sender name, receiver name and a phone typed with spaces; confirm no-match text.
   - With completion permission, tap **Edit booking details**, change contacts, destination
     branch/location, contents and value, save, and confirm the summary and completed parcel use
     the corrections while charge and CS choices are kept. Confirm invalid phones or value block
     save, and that changing a saved customer without `CanUpdateCustomers` shows the server error.
   - Complete sender/receiver/split pay-now drafts.
   - Confirm concurrent claim and expired draft errors do not create bookings.
6. Call center:
   - Confirm Assigned calls contains only the signed-in user's Arrived, Contacted, and Returned to Office assignments for the current branch.
   - Search by booking, tracking, receiver, and telephone; confirm an unassigned parcel cannot be found.
   - Open the device telephone app from an assigned parcel; verify a missing telephone disables the action.
   - Save a missed call with Send arrival SMS and keep for follow-up. Save an unavailable call
     with Keep for follow-up. Confirm both require a next action and remain visible after reload.
   - Call from Delivery addresses and return from the dialer. Confirm no call result was recorded.
   - Try Picked up with a blank response or missing preference. Enter a note, choose Keep for
     follow-up, and verify both the note and open call are visible.
   - Choose Office pickup and verify Awaiting Pickup. Choose Home delivery on another parcel
     and verify it enters Delivery addresses. Check both completed calls in Include saved outcomes.
   - Verify SMS defaults off for Picked up. Opt in and check that the dispatch links to that attempt.
   - Select several eligible parcels, confirm their matching outcome, and verify the maximum
     SMS count is shown when enabled. Verify a stale parcel prevents the entire batch from saving.
   - Enable a second receiver for pickup and verify validation for a missing or short telephone.
   - Verify arrival SMS acceptance, provider failure, and a missing receiver number. Use Send
     arrival SMS to retry and confirm it creates no additional call attempt.
   - Switch to Delivery addresses, validate address and fee, and save collection.
7. Receiving discrepancies:
   - Select expected parcel or enter unmatched identifiers.
   - Require notes and photo; test denied camera and failed photo upload after successful create.
8. Delivery-change review:
   - Approve, reject, handle already-reviewed conflict, and reject another branch.
9. Customers:
   - Search, inspect read-only, update limited contact fields, and handle duplicate-phone conflict.
10. Super Search parcel details (see [Parcel details and history](PARCEL_DETAILS.md#clients)):
    - Search for a saved CS parcel and an unflagged parcel. Verify **CS · Call sender** on the
      flagged result and details. Compare the same parcel in receiving, pickup, and receiver
      signatures, and check a batch with one flagged and one unflagged parcel.
    - Open a home-delivered parcel; switch Overview, People, Payments, Delivery, History.
    - Overview: status, rider line and Created By under it; a deleted parcel shows who deleted it
      and why.
    - People: sender/receiver phones, route, call-center agent, Handled By names.
    - Payments: charges and paid/outstanding totals; each payment shows Received By, voids show
      who voided and why.
    - Delivery: rider, assigned/handed-over/returned times, front desk, confirmations.
    - History: timeline newest first, grouped by day, each entry with user and branch; pull to
      refresh reloads it. With the history endpoint unavailable, the other tabs still load and
      History shows the error.

## Regression checks

1. `bun run --cwd apps/mobile typecheck` passes.
2. Rebuild and install the Android app after native scanner configuration changes; confirm the release APK detects QR codes without a prior model download.
3. Publish a newer Android build while production MinIO uses its internal HTTP endpoint; confirm **Update now** receives an `https://` app URL, downloads the APK, verifies its SHA-256, and opens the installer without the “update URL must use HTTPS” error.
4. Confirm a missing, altered, or expired mobile-update download signature returns 401 and does not stream the APK.
5. Login, forgot, reset, and set password screens still render correctly.
6. Home quick-access links only show modules user has permission for.
7. With the company device-verification module off, sign in and restore a saved native session
   without a device credential. With it on, confirm a pending or revoked device cannot sign in or
   restore a session, and an approved device can. See
   [Native Device Registration](DEVICE_REGISTRATION.md).
8. Typecheck alone does not prove imports resolve at runtime. Run a Metro bundle
   (`npx react-native bundle --platform android --entry-file index.js --bundle-output <tmp>`) and
   confirm no "Unable to resolve module" error. Then scan a parcel on Receive, open the incoming
   receive process, edit the parcel details, and save. It must save without a "cannot find
   module" error. The fix is that Metro now resolves `@/shared/*` from the root `src/`.

## Location Services, Charge Agent and Receiving Quotas

- At a destination with one receiving location, verify booking selects it automatically. With
  multiple locations, require a selection; switch destinations and verify no stale location remains.
- For mobile booking, mobile self-booking completion and the mobile draft editor, verify blank,
  failed/empty, loading and stale pickup locations block submission. Retry a failed lookup.
- Repeat required-location validation on web/desktop self-booking completion: the button stays
  disabled without a valid location and the submit handler cannot send an empty/NULL location.
- Confirm arrival once and verify receipt time, authenticated receiver and pickup location are saved
  together. Repeat with an old status-only mobile client and verify the same backend behavior.
- Open an Awaiting Pickup/called parcel with a missing historical receipt timestamp; Confirm Arrived
  must be disabled in the updated client and a forced POST/legacy PATCH must return 409 without
  changing status, caller or call marker. Repeat with delivered and wrong-branch parcels.
- Run concurrent arrival requests, a mixed eligible/ineligible bulk batch and a stale consignment
  item; verify one receipt at most and no partial updates or backwards status changes.

- Apply migration `0082` to the test database; verify old locations default to both services.
- Disable receiving on a sending-only location and confirm it disappears from mobile pickup
  options, web parcel creation, public self-service and staff completion destination lists.
- Attempt booking from a receiving-only assigned source; expect a clear error and no new parcel.
- Enter a charge and select the required charging agent; retry failed agent lookup, reset the
  form, and confirm missing/foreign/inactive agents cannot submit a valid attributed booking.
- Scan, search and receive above the request quota, including consignment receive/close;
  verify authentication, scope, permissions and duplicate scan prevention still work.
- Verify invalid-token traffic and unrelated parcel updates remain rate limited.
- On web/desktop Self-Service Bookings, search names/phones/content/status, scroll and paginate;
  view without completion rights, correct customer details, contents and declared value, test
  saved-profile permissions and stale edits, and verify pricing survives edits and completion uses
  the corrected contacts, contents and value.

Public self-service in a phone browser: submit a booking, use **New booking** to open a blank
form, and repeat up to 5 total successful submissions for one scan. Verify completed count,
receiver/content isolation, the shared 15-minute server deadline and no New booking button after 5.
Also choose **Multiple receivers**, add 2–5 receivers, use Back from each step, submit once and
verify one booking code per receiver plus the group code; in staff mobile lists verify the
“Group XXXXXXXX · n of N” label and group-code search. Refresh after the limit and require a rescan; rescan and start a fresh batch. This applies to
the public QR website; the staff mobile completion/print workflow is unchanged.

Self-service duplicate prevention: double-tap Submit, retry after a lost response, and send two
concurrent requests with the same token/details. Verify one draft ID, one count increment and the
same success response. Retry changed contents under the used token and require 409. Retry a
failed database save and verify the original token still works. Refresh the success page and
confirm it does not re-POST the previous form.

Delivery cashier shift sales: receive GHS 30 principal and GHS 60 delivery fee, open Sales Report
from the shift, and confirm **To Be Paid received = GHS 30** and **Delivery fees received = GHS 60**.
Keep **Payments = GHS 90**. Verify partial payments, multiple methods/parcels, zero collections,
voided-payment exclusion after refresh, and that unrelated cashier payments and **Outstanding
To Be Paid** are not included in either delivery subtotal. Compare with web and its printout.

Parcel creation customer-name popup: for both sender and receiver, search an existing primary or
secondary phone, select the correct match, tap the pencil and save a corrected name. Confirm ID
and numbers stay unchanged, both roles refresh if the same customer is selected, and the newly
processed parcel/sticker uses the saved name. Test failed updates, blank/overlong names, repeated
Save taps, Cancel and missing `CanUpdateCustomers`. Existing parcel name snapshots must remain
unchanged and no duplicate customer or premature booking should be created.

## Receiving office QA

- Search for an awaiting-pickup parcel with an office in Super Search and Shelf Picker Update.
  For the same booking, confirm the office in Waiting for Pickup or Receiver Cashier as
  applicable, and in the assigned call result and Call Outcome dialog. Correct the office in
  Super Search, then repeat the searches and verify the updated office. Check that a parcel
  without an office still shows its pickup location.

- In web or desktop **Locations**, open Anloga Junction and verify four offices are available.
  Rename one and add another. Check that a case-insensitive duplicate is rejected. Open a
  different receiving location and confirm it has its own office.
- On web or desktop, delete an unused office and confirm it disappears from mobile receiving
  options after reopening the picker. Try deleting an office linked to an active or delivered
  parcel and confirm the office remains. Delete the last unused office at a test location, save
  an unrelated location edit and confirm the office stays deleted.
- Receive a parcel at a single-office location on mobile without selecting an office. Search by
  booking code and verify the automatically assigned location and office in Super Search,
  parcel details and Waiting for Pickup when ready.
- At Anloga Junction, verify mobile Confirm Arrived requires an office. Select Office 3, then
  repeat by web manual receive, web bulk receive and web/mobile consignment scan. Verify the
  saved office and receipt. Test an invalid office ID and confirm neither the parcel nor the
  consignment checklist advances.
- From Super Search, open a parcel's Overview and change Office 3 to Office 4. Return to the
  results and verify Office 4 appears. Check queue and pickup search results for the same parcel.
  Verify the original receipt date. Try the same change from a different branch and after handover.
- Search for a pre-existing parcel at Anloga Junction whose office has not been verified. Confirm
  the location is visible and staff can add the office once confirmed. Public tracking should
  show the assigned location and office for Awaiting Pickup and omit them after handover.

## Other Customer Booking

- With booking permission, open **Other Customer Booking** from both the Operations Hub and
  the drawer. Check the web **Booking & Shipping** link and direct route. Without booking
  permission, verify the entries are hidden and direct access is denied.
- Look up each eligible sender category by primary or secondary phone. Confirm the name and
  category appear. Look up an Individual-only number and an unknown number, and verify the
  form cannot save. Change the number after selecting a sender and verify selection clears.
- Book with an Individual recipient. Check a normal Business charge, a Family or Friends
  zero-charge booking and a Staff booking that requires an active receiving employee.
- Change the sender profile to Individual after selecting it. Saving the stale selection
  must fail without creating a booking. The regular Parcel Create flow can still book for
  an Individual sender.

## Parcel handover and booking checks

- Open a self-service draft by its submission code or by either customer's name or phone. Release
  the claim and confirm a different agent can claim it. Try completing the first agent's stale form.
- Create a mobile split booking and collect only the sender share at Sender Cashier. Check the
  remaining receiver balance. Enable home delivery on a second booking and verify that receiving
  routes it to the home-delivery address queue.
- Print CS and home-delivery stickers and confirm different sender and receiver numbers are
  preserved. Reprint from source and destination after correcting the receiver. Check that a
  returned parcel keeps its original tracking code and reprints the same return tag.
- Issue a queue ticket before and after midnight Ghana time. Check location-level enablement,
  new code, Shelf Picker visibility, second receiver phone lookup, hold comment and resume.
- On an assigned delivery, request a surcharge and changed address. Approve it and verify the
  new total. Request and verify an OTP before collecting the signature. Try a token from another
  rider or receiver.
- From Operations, create a complaint with a photo and a saved audio file. Verify the ticket
  and both files can be retrieved by Customer Service. Repeat with each type separately.
  Check file picker cancel, unsupported media, oversized files and a failed upload.
- In Receiver Cashier, delegate a parcel to another receiver cashier in Assist and Cover.
  Verify OTP and save the signature from mobile. Confirm and print in Vipex Desktop, then
  check the original owner's session amount and the report's delegate name.
- Leave a single-parcel handover dialog and Receiver signatures list open in Vipex Desktop.
  Save a signature from mobile. Repeat with the two clients using different API processes.
  Verify the preview loads within about four seconds and the list shows **Ready to confirm**
  within about 15 seconds, without reloading either screen. While mobile Receiver Signatures is
  open, put the app in the background and verify the checks pause, then resume on return. In the
  foreground, confirm single-parcel requests use `wait=0` about every 60 seconds while the
  WebSocket is connected, with an immediate request after each saved or confirmed signature.
- Live push: with the Desktop dialog and list open, save a signature on mobile and verify both
  update within about a second. Block the WebSocket (for example, airplane mode on the desktop's
  network briefly, or stop nginx WebSocket proxying on a test server) and verify the screens fall
  back to the four-second and 7.5-second checks, then return to push after reconnect.

## Rider queue and OTP recovery

- Throttle or fail the history and analytics endpoints. Open **Assigned Deliveries** and
  verify active stops still appear. Stall the assignment endpoint and verify an error and
  **Retry** appear within 20 seconds. Retry after restoring the connection.
- With a dispatched parcel, request an OTP and verify the remaining time starts counting
  down. Enter an incorrect code, check the inline error and verify the rider stays signed
  in. Enter the correct code, reopen the handover, sign and confirm.
- Test near-expiry and expired codes, resend cooldown, slow and rejected SMS, and an
  interrupted send/verify response. The same rider and receiver can resume a valid session.
  A different rider or receiver cannot use the original code or token. A successful
  handover consumes the token.
- Turn **pickup OTP off** for the destination branch and refresh Assigned Deliveries. Open
  Confirm handover: the "Receiver OTP is disabled" notice shows, there are no OTP fields, and
  the signature pad shows straight away. Confirm stays disabled until the receiver signs, then
  succeeds. Repeat on web Rider Current. Turn the setting back on without refreshing and confirm
  the server rejects the handover with "Verify the receiver OTP"; refresh and the OTP step returns.

## Live mobile Queue Management

- Search by receiver number and issue queue tickets for at least three parcels while
  each prior ticket stays open. Verify each parcel gets a unique code and retrying
  one parcel returns its existing code.
- Open Queue Management and Shelf Picker Update on separate devices, with a web
  queue board as well. Issue, hold, resume, assign, reassign and complete a ticket.
  Watch each relevant screen update and confirm the assigned picker sees an in-app notice.
- Check that the board defaults to the staff member's pickup location when enabled,
  filters correctly, and identifies the next unheld ticket per location. Share a ticket
  from a different pickup location and check the location and phone against the ticket.
- Test SMS failure and an interrupted issue response. Confirm that the saved ticket can
  be found or shared. Disconnect live updates and verify refresh on reconnect. Search
  directly by ticket code and verify pagination for a common receiver name.
