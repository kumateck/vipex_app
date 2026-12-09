# Receiver Cashier signatures

In Branch Management, enable **Require Receiver Cashier signature** for the destination branch.
The setting defaults to off. It applies to Receiver Cashier collections, including parcels with
only storage fees due. **Require receiver OTP** remains a separate branch setting.

## Processing, signing, and confirmation

1. In **Receiver Cashier**, open the parcel, select the collector and parcel associate, verify
   OTP if required, and choose **Request Signature**. The server validates and saves the proposed
   principal/storage collection without creating payment records, posting tax, or reducing the
   outstanding balance. The parcel stays Awaiting Pickup and leaves both ordinary
   Receiver Cashier and Waiting for Pickup lists. The cashier’s open dialog switches to waiting
   for the signature. A cashier can also reopen the handover from the Receiver signatures list.
2. In React Native, open **Operations → Receiver Signatures**. The open list refreshes when the
   request is recorded. Open the parcel, ask the customer to sign on the screen, and tap **Save
   signature**. On Windows Vipex Desktop, the cashier can instead use **Sign on Topaz** for the
   same parcel. In Chrome or Edge on Windows and in Windows Vipex Desktop, use **Sign on Wacom**
   for a connected STU-300. A signature submission records the drawing and leaves the handover pending.
3. In Vipex Desktop, **Receiver Cashier → Receiver signatures** changes to **Ready to confirm**
   after the signature is saved. The open dialog automatically loads the preview and enables
   **Confirm Received** when the preview is ready. Confirm when the customer has the parcel. The
   server records payment, posts applicable tax, marks it delivered, and closes the pickup ticket
   in one transaction. A failure rolls back all of these changes and preserves the signed request
   for retry. The desktop app then prints the receipt by default. If Digital Receipts
   is enabled, the cashier chooses delivery options in this confirmation dialog.

Open screens update live. Web Receiver Cashier, Vipex Desktop and mobile Receiver Signatures
subscribe to the branch WebSocket (`channel=pickup-queues`). Each handover change (a new signature
request, a saved signature, a confirmation or a cancelled delegation) publishes a
`receiver-handover.changed` notice after its database commit, on every API process. Open screens
then re-read their list straight away, without using the revision shortcut. While connected,
screens also re-check every 60 seconds to catch changes that sent no notice. If the socket is
down, they fall back to polling: the open single-parcel dialog about every four seconds, and the
lists about every 7.5 seconds, reconciling with the database about every 15 seconds. Older mobile
builds keep polling.
Users need `CanCreateReceiverPayments` and an assigned destination branch.
Desktop confirmation requires an open cashier session. Web Receiver Cashier can initiate a
signature request, capture on Wacom, and see its status. Desktop owns confirmation and physical printing.

A parcel stays resumable if the pad disconnects, the customer cancels signing, or either app
closes. Reopen it in Receiver Signatures; a new request's payment remains unposted until
**Confirm Received**. Only the first successful
capture is retained. Confirming twice does not deliver or print twice. If the receipt fails to
print after delivery, use Receiver Cashier → Delivered → Reprint Receipt. Turning the setting
off affects future requests. Existing pending parcels still require a signature and confirmation.

### Find and continue an interrupted handover

Receiver Cashier on web and Desktop has three tabs at the top of the page: **Awaiting Pickup**
(parcels needing collection, **Hand over multiple parcels**, and the single-parcel signatures
section when the branch requires signatures or a request is pending), **Receiver signatures**,
and **Delivered** (receipt reprint). These tabs replace the former status dropdown.

The **Receiver signatures** tab is always shown, even when the branch setting is off and the list
is empty. It has two lists, each marked **Awaiting signature** or **Ready to confirm**:

- **Multiple-parcel signatures**: Receiver Cashier batch requests at the active branch, showing
  the receiver name and telephone, the parcel count, and each parcel's booking code and parcel
  details. It refreshes every four seconds and follows the main search. Confirmation stays in the
  **Hand over multiple parcels** dialog that started the request.
- **Single-parcel signatures**: each pending handover shows its booking code, receiver name
  (parcel snapshot, else current customer name), receiver telephone, parcel details, collector,
  associate and pickup office, with **Open handover** / **Review signature**.

Internal IDs are never shown. Mobile Receiver Signatures uses the same booking code, receiver,
telephone and parcel details on single-parcel cards. Batch cards show each booking code and
parcel details. `GET /payments/receiver-handovers` rows now include `receiverName`,
`receiverTelephone` and `parcelDetails`.

On web and Desktop, the main **Receiver Cashier → Awaiting Pickup → Search** searches both
parcels needing collection and the **Receiver signatures** section. It includes **Arrived at
Destination** and **Customer Contacted** parcels with a balance, so an arrival call is optional
for walk-ins. The normal OTP and signature requirements apply. Search once by booking or
tracking code, sender/receiver/second receiver name, collector name, or the primary/secondary
phone of the sender, main receiver, second receiver or collector. Pending
requests appear in Receiver signatures even when their principal balance is zero or the branch
has since disabled signature requirements. Search changes reset the pending list to its first
page. The pending request stays out of the ordinary payment table to prevent a second collection.

Web, Desktop and updated mobile builds use brief requests to check for single-parcel signatures.
When a check returns an unchanged marker, the screen keeps its current page. The server re-reads
an exact handover after four seconds and list pages after 15 seconds to catch saves on another
process. A local change or server restart forces a fresh read on the next check. Web and Desktop
pause checks in hidden windows and check on return. Mobile pauses when the screen loses focus
or the app goes to the background. Older clients keep the four-second long-poll protocol.

On web and Desktop, a stalled check has a ten-second request timeout. Failed refreshes keep the
shown requests. **Unable to refresh signatures. Retrying…** appears only before the first page
loads or after three consecutive failures. Retries back off from 3 to 30 seconds. The main
Receiver Cashier table keeps its rows during background refreshes and shows **Updating…**.

### Continue after a delivery reversal or a lost request

**Receiver signatures** lists only parcels with a pending request. A parcel has none when the
request was never sent or when its delivery was confirmed and then reversed (for example for a
wrong printout): the reversal voids the receiver payment and restores the balance and pre-handover
pickup status where recorded. The earlier handover and signature are not reused. Such a parcel is under
**Awaiting Pickup**. If a search in the **Receiver signatures** tab matches parcels that still need
collection, the tab shows how many and a **Show in Awaiting Pickup** button that keeps the search.
Open the parcel there, verify a new OTP where required and choose **Request Signature**; the new
request then appears on mobile Receiver Signatures, and Desktop confirms it as usual. The new
payment belongs to the confirming cashier; the voided payment remains voided.

Mobile **Receiver Signatures** search accepts booking/tracking codes, names and phones. When a
search finds no pending request, mobile explains that the cashier must first verify OTP and choose
Request Signature, and that a reversed delivery needs a new request.

Any cashier with `CanCreateReceiverPayments` at the same destination branch can reopen the request;
it is not filtered by the initiating cashier, session, pickup location, or request date. An open
ticket referenced by the request remains valid across days. Desktop confirmation uses the final
cashier's active session, even if the initiating cashier's session has closed. Receiver Signatures
on mobile uses the same expanded search endpoint; mobile captures the signature and Desktop
confirms receipt. The Delivered tab remains for delivered receipts only.

If required OTP is unavailable before preparation, no payment or pending handover is created.
The parcel remains in the ordinary collection flow; another cashier can search and complete it
later with valid OTP (or an authorized OTP exception) and a current ticket where required. A
saved request still rechecks its payment/storage balances and original open ticket at confirmation;
changed storage accrual, charges, receiver, or an ended ticket must be resolved before completion.
A storage fee clearance request opened for the parcel (pending approval, approved for finance, or
returned for review) also blocks preparation and confirmation while storage is outstanding; see
[Parcel operations](PARCEL_OPERATIONS.md#storage-fee-clearance-reconciliation).
Search does not bypass these guards or rewrite earlier payments. See the
[23 November incident investigation](incidents/2026-11-23-interrupted-receiver-handovers.md).

Payment is attributed to the cashier who confirms receipt, using that cashier's active session
and the confirmation-time tax rules. Audit records link the payment to its handover ID and retain
the operator who originally requested the signature. Signature capture alone never records money.
Branches without required signatures and signed batches already record payment and delivery in
the same transaction and retain that behavior. This rule applies to receiver handover collections;
sender payments remain independent of destination pickup.

A parcel fully paid by its sender, with no other outstanding charges, needs delivery confirmation
only through **Waiting for Pickup**. Another authorized operator may complete that handover;
the sender payment's amount, cashier attribution, timestamp, receipt and tax records remain
unchanged, and no receiver payment is created. If the sender paid only part of the charge, retain
that payment exactly and collect only the remaining receiver balance. The no-cash recovery below
can reverse only premature receiver payments; it must never void or reassign a sender payment.

Pending handovers created by older server versions may already contain posted payments. They
retain those exact payment records and confirm without charging again unless System Admin first
recovers a verified no-cash case using the operation below. Ordinary confirmation does not void,
backdate, or reassign historical payments. No database migration is required. Deploy the server
before updated clients; older clients may
still display the former payment-recorded wording until updated.

When the original cashier confirms that no physical cash was received, ask System Admin to use
**Technology → Maintenance Scripts → Recover receiver handover with no cash received** for the
specific booking. A fresh preview and explicit no-cash confirmation are required. The recovery
voids the premature postings, excludes eligible unfiled tax, restores the balance and retains the
handover/signature with a deferred collection plan. Another authorized cashier can then reopen
it and receive payment attribution only at successful **Confirm Received**. Cases with saved
cash/bank reconciliation, accounting journals, filed tax or electronic payments require Accounts
review. See [recovery rules](SYSTEM_MAINTENANCE.md#recover-an-unpaid-receiver-cashier-handover).

## Batch handover

**Receiver Cashier → Hand over multiple parcels** is available on web, Desktop and mobile.
Search by receiver telephone and select 2–20 parcels with a balance due. After one OTP is verified,
the main receiver signs once. Confirm to record the selected payment method and deliver the
whole selection in one transaction. It requires an active cashier session. The web and mobile
signing pads are available. Windows Vipex Desktop supports Topaz, and Windows Chrome, Edge,
and Vipex Desktop support Wacom. Confirmed payments remain eligible for
per-parcel receipt reprint in **Receiver Cashier → Delivered**. Existing pending signatures use
the single-parcel flow above. See [Parcel operations](PARCEL_OPERATIONS.md#hand-over-multiple-parcels).

For a desktop-initiated batch, verify its OTP. The dialog then automatically publishes the
signature request to mobile (once per OTP verification) and shows "Waiting for one signature".
**Sign here instead** cancels it and shows the local pad; **Request signature on mobile** sends
it again. A failed automatic request shows its error and the local pad stays available.
On Android or iOS, open **Operations → Receiver Signatures**. The **Multiple-parcel signatures**
section shows one request with every selected booking and tracking code. Review the list, choose
**Sign for N parcels**, and save one drawing. The desktop dialog checks for the signature every
four seconds and displays its preview. The initiating operator then confirms the payment and
handover for that exact selection. Payment and delivery occur together at confirmation.

The same remote signature flow supports desktop **Waiting for Pickup** batches. Mobile users
with `CanCompleteOfficePickup` see office-pickup requests, and those with
`CanCreateReceiverPayments` see cashier requests at their active destination branch. The
single-parcel cashier list continues to require the cashier permission. Signing retains the
mobile capture operator separately from the desktop operator who confirms the handover.

Requests last until the verified batch proof expires. Reopening the mobile screen restores the
saved request and any existing signature. Keep the initiating desktop batch dialog open for
confirmation. **Sign here instead** cancels the mobile request and returns to the local pad.
Each replacement request has a new ID, so a drawing from an older open mobile dialog is rejected.
The server retains the first successful capture and rechecks every member's receiver, status,
balance and queue before signing and before confirming. A changed member requires refreshing the
selection. A resend invalidates the previous proof after successful dispatch. Expired, completed
and cancelled requests leave the mobile queue. The batch list includes the parcel references
and note indicators. It excludes OTP codes, verification tokens and signature images.

Migration `0101_batch_mobile_signature` must precede the updated server and clients. It adds a
private JSON request/capture field and pending-request index to `parcel_receiver_otps`.
Request, capture and cancellation write batch audit events with the selected parcel IDs. The
image and OTP are excluded from those audit events.

## Windows Topaz setup

Use the Topaz SignatureGem T-LBK462-HSB-R connected by USB. Install the manufacturer's
[SigWeb service](https://www.topazsystems.com/sdks/sigweb.html) using the pad's exact model.
Download the official `SigWebTablet.js` from the same page and place it in
`<Vipex Desktop user data>/topaz/SigWebTablet.js` on each signing workstation. If the file is
missing, **Sign on Topaz** reports the full path on that workstation. Test the hardware in the
vendor demo first and then inside the installed Vipex Desktop app.

The desktop client checks that SigWeb returned points and a readable image with ink. The server
checks the bounded image and native signature data formats. Mobile uses the shared drawing pad,
and the server requires a visible stroke. The saved record ties the capture to the parcel,
collector, capture operator, and time. Topaz's native signature string is retained with the
image and omitted from list and preview responses. Neither capture method checks handwriting
against a known sample. OTP verifies access to the registered receiver phone where required.

## Windows Wacom STU-300 setup

1. Install **Wacom STU-SigCaptX** from the [Wacom STU SDK download][wacom-setup] on the Windows
   signing PC. Use the combined installer if the workstation also needs its Wacom driver.
   The service uses a secure WebSocket at `wss://localhost:9000/ws`.
2. Connect the STU-300 or STU-300/K by USB. Close Capture Analyser and PenData so Vipex can
   open the pad. Run Wacom's PortCheck if the capture window cannot connect.
3. Open **Settings → Device Approvals → Test Wacom signature pad**. In Chrome or Edge, allow
   local network access if the browser prompts. Sign on the pad, check the preview, try
   **Clear**, sign again, and choose **Use signature**. The test discards the drawing.
4. Repeat using the updated Windows Vipex Desktop. Then try **Sign on Wacom** on a test
   parcel in **Receiver Cashier → Receiver signatures**. For a batch, verify the OTP, pick
   **Sign here instead** if a mobile request is open, and choose **Sign on Wacom**. Confirm
   only after checking the preview and selected parcels.

Wacom captures save a PNG marked with the `wacom` source. Pen coordinates and pressure stay
in the capture window. Capture keeps an individual handover pending until desktop confirmation.
Batch capture follows the existing batch confirmation rules. The Device Approvals test
requires the existing device approvals permission and does not create a handover.

[wacom-setup]: https://developer-docs.wacom.com/docs/stu-sdk/windows-sdk/sigcaptx/sigcaptx-getting-started/

## Data and failure handling

Migration `0094_receiver_cashier_signature` adds the branch setting and a private pending handover
field to parcels. New pending records also hold a private payment plan with the selected method,
principal/storage amounts, charge, existing payment IDs, and optional MoMo reference. These plan
details are not exposed in the signature list or preview. The record holds the collector,
associate, queue reference, and any saved signature. Completion moves the signature into the delivery confirmation
snapshot and adds a parcel history event without raw signature content. The server rejects wrong
branch, stale handover, missing signature, changed payment or pickup ticket, and open reconciliation
cases. Confirmation revalidates the proposed collection against current principal and storage
balances and the original active payment IDs. Changed charges, accrual, payments, or queue state
block posting; staff must resolve the mismatch before retrying. Legacy already-paid requests
retain their existing accrued-storage checks. Closing the dialog or saving a signature creates
no payment and does not clear the receiver balance. Confirmation retries are idempotent, including
concurrent requests; the delivery reversal snapshot contains only payments created by that
confirmation so existing sender payments remain intact.
An existing delivery reversal clears the active delivery snapshot.

## QA

- Fully pay a parcel as the sender, then confirm its handover as another operator in Waiting for
  Pickup. Compare complete payment and tax records before/after: they must be identical, with no
  new receiver payment. For partial sender payment plus recovered receiver collection, verify the
  complete sender payment remains unchanged. A pending request referencing a sender payment must
  be rejected by no-cash recovery. Automated coverage: `tests/server/sender-paid-handover-preservation.spec.ts`
  and `tests/server/unpaid-receiver-handover-recovery.spec.ts`.

- Search the main Receiver Cashier field for an unsigned and a signed pending request by code,
  receiver name and primary/secondary phone. Find it under Receiver signatures; open it and
  continue without preparing a duplicate payment. Repeat as another cashier the following day,
  after closing the original cashier's session and disabling new signature requests at the branch.
- Paginate the pending list, then search for a request on a different page. Verify that the
  first matching page loads, including after changing searches back and forth. Switch to Delivered
  and verify that only delivered receipt results are offered. Simulate a pending-list load failure
  and verify that the retry message remains visible even if new signatures are disabled.
- With required OTP unavailable, attempt completion and verify that no payment, tax posting,
  delivery, or pending signature request is created. Return on another day, obtain a current
  ticket if needed, and complete with another authorized cashier. Confirm historical paid requests
  reuse their payments and new requests post exactly once against the final cashier.
- Automated resumption/search coverage: `tests/server/receiver-handover-resumption.spec.ts`.
- Leave Receiver signatures open on web or Desktop with no handover activity. Verify that the list
  stays visible, quiet requests complete without a server wait and return `unchanged` between
  15-second database rechecks. Verify checks pause when the window is hidden and resume when it
  becomes visible. Request or sign a handover from another device on the same API process and verify
  the list updates on its next check. Repeat with separate API processes. Verify the open Desktop
  dialog loads the preview within about four seconds and the list shows **Ready to confirm** within
  about 15 seconds. Repeat after restarting the server. Stall a web/Desktop check and verify it
  retries after the ten-second timeout and initial three-second backoff.
  Automated coverage: `tests/server/receiver-handover-watch.spec.ts` and
  `tests/server/receiver-cashier-signatures.service.spec.ts`.
- Confirm a signed handover, reverse the delivery, then search Receiver Cashier by booking code
  and by the second receiver's phone. In the Receiver signatures tab the search shows the
  Awaiting Pickup notice and **Show in Awaiting Pickup** keeps the search. Request a new signature,
  sign on mobile and confirm on Desktop: exactly one active receiver payment (the confirming
  cashier's) remains and the reversed payment stays voided. On mobile, search a code with no
  pending request and verify the "ask the cashier to Request Signature" message. Automated:
  `tests/server/reversed-receiver-handover-resumption.spec.ts` and
  `awaiting-pickup-matches-notice.test.tsx`.
- Open Receiver Cashier at a branch with **Require Receiver Cashier signature** off and no pending
  requests. The **Awaiting Pickup**, **Receiver signatures** and **Delivered** tabs are visible;
  **Receiver signatures** shows the empty list instead of hiding it. Create a pending request and
  verify it appears in both Awaiting Pickup and the Receiver signatures tab with its booking code,
  receiver name, telephone and parcel details, and no internal ID. Start a batch mobile request
  and verify it appears under Multiple-parcel signatures with every booking code and parcel
  details, then changes to Ready to confirm after mobile signing. Switching tabs keeps
  the tabs in place, and Delivered hides batch handover and the pending list.
- Verify a batch OTP on web/Desktop and do not press **Request signature on mobile**. The request
  must appear in mobile Receiver Signatures automatically. **Sign here instead** must not
  republish it until the button is pressed or a new OTP is verified. Automated coverage:
  `tests/utils/batch-mobile-signature-auto-request.spec.tsx`.

- Start a two-parcel batch on desktop in each workflow and verify the OTP (the mobile request is
  sent automatically). Find it on Android and iOS using the second parcel's booking/tracking code.
  Review all members, save one signature and verify the open desktop preview updates. Confirm
  once and verify both parcels record that batch and mobile capture operator, with one payment
  per cashier parcel. An unselected third parcel must stay Awaiting Pickup.
- Retry mobile capture and desktop confirmation concurrently. Keep the first saved drawing,
  with one set of payments and deliveries. Change a ticket, receiver or balance before signing
  or confirmation and check the entire operation fails. Check expiry, wrong branch/company,
  wrong workflow permission and a cancelled/replaced request from a previously opened dialog.
- Automated coverage is in `tests/server/parcel-batch-signature.spec.ts`. Native screen and
  hardware QA remain device checks.

- With the setting on, open Receiver Cashier on desktop and Receiver Signatures on mobile.
  Process a parcel and verify it appears on mobile without a manual refresh. Check that it
  remains undelivered, the pickup ticket is open, the receiver balance is unchanged, and there
  are no new payments or tax postings. Keep the payment
  dialog open and verify it switches to waiting for the signature.
- Sign on mobile. Check that desktop shows Ready to confirm without a refresh, that the preview
  matches the drawing in the same open dialog, and that confirmation prints the receiver receipt
  and closes the ticket while recording payment exactly once. Saving the signature alone must
  leave the balance unchanged. Repeat by closing the dialog and reopening the unsigned handover from
  the list. Confirm the button stays disabled until the signature preview is ready.
- Repeat with the Topaz pad. Test clear, cancel, blank capture, unplugging the pad, reopening
  the app, and signing again. Include one combined principal and storage receipt.
- Try concurrent confirmations, no signature, an expired required OTP, and another branch or
  a user without permission. Verify no extra payment, delivery or automatic print.
- Turn the setting off with one parcel still pending. Verify the pending parcel can still be
  confirmed and the next Receiver Cashier payment follows the immediate delivery flow.
- Confirm a legacy already-paid pending handover without inserting, modifying, or voiding its
  payments. Confirm a new request as another authorized cashier with an active session and check
  that payment attribution follows that final cashier. Block a closed confirmation session.
- Change the charge, existing payments, storage accrual, or ticket between request and confirmation;
  verify no payment or delivery is committed. Simulate failure after settlement and verify payment,
  audit, balance, and pending state roll back together; retry once successfully.
- Automated coverage: `tests/server/receiver-cashier-signatures.service.spec.ts` and
  `tests/server/receiver-handover-payment-confirmation.spec.ts`, including principal plus storage,
  storage-only collections, legacy pending records, rollback and duplicate confirmations.
