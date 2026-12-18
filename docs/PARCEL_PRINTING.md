# Parcel Printing

## Purpose

The application prints parcel stickers and A5 customer documents from the browser and desktop application. Mobile receiver-paid creation and completed self-service bookings can also open the phone's native print dialog for a parcel sticker. Printing is part of parcel creation, payment, receiving, and reprint workflows, but a successful print is not the authority for whether the parcel or payment exists.

Self-service completion retains a completed-booking panel on web, desktop and mobile, with manual
**Print Sticker** and a positive whole-number copy input. It prints only the saved parcel's sticker;
retrying a print never resubmits completion. Web/desktop retain the shared sticker module/session
gates and routing. Mobile retains print retry and a separate usage-log retry, and can retry loading
destination names before printing. Every sticker attempt verifies the saved parcel payment state
with the server before opening a browser/phone print dialog or submitting a desktop print job.
See [Self-Service Booking](SELF_SERVICE_BOOKING.md#payment-and-printing) for completion workflows.

### Verified sticker payment status

Only **PAID**, **TO BE PAID**, and **CREDIT** can be printed, on web, desktop and mobile. Unknown,
missing, `PENDING`, and `UNPAID` states block printing; no status defaults to **PAID**. A form's
selected payment option or planned sender contribution is not proof of payment.

After **Collect Payment** or sender confirmation succeeds on Sender Payments or the creation
payment dialog, the first sticker/receipt print uses that completed cashier transaction. It does
not issue a second payment-verification request. A failed collection never supplies this
confirmation; selecting a payment option or clicking the button before success does not authorize
printing. Full sender settlement prints PAID; a confirmed receiver balance prints TO BE PAID.

Initial bookings without a completed cashier transaction and all sticker reprints request
`GET /v1/shipments/parcels/sticker-payment` with the saved booking and tracking codes. This includes
Consignments, outgoing In Transit, and manual duplicates from the creation receipts panel. The
server reads a consistent snapshot of the parcel, active non-credit principal payments
(excluding voided payments), and its posted sender credit ledger. It returns:

- **PAID** only when recorded sender and receiver principal payments exactly cover the charge.
- **TO BE PAID** with the current receiver balance only when the saved receiver allocation is
  positive and covers the outstanding principal. An uncollected planned split contribution blocks
  printing. The persisted allocation may already be the remaining balance after payment; it is
  not treated as the original split to recompute a sender shortfall. Receiver payments reduce the
  amount; full settlement becomes PAID.
- **CREDIT** only when the saved parcel uses credit and its matching sender/parcel credit ledger
  entry covers the charge. Selecting credit without the posted entry is insufficient.

Previously confirmed parcels use their existing payment/credit records for reprinting; they do
not need another collection or confirmation. The payment and credit totals must be correlated
with the outer parcel ID, company and sender in the generated database query. A missing table
qualification previously made the verifier compare a payment's parcel ID with that payment's
own ID, returning zero paid even when the saved payment fully covered the charge. The same
correlation fix applies to sender, receiver and credit totals across every client using the
verification endpoint. No financial backfill or parcel/payment update is required for this fix.

Unpaid sender bookings, unconfirmed split contributions, missing/zero/invalid charges, overpayment,
inconsistent amounts, missing credit approval, deleted/cancelled parcels and unavailable payment
verification block initial/reprinted stickers requiring that lookup. Errors are visible and retry
rechecks the server. There is no cached/offline fallback for reprints. The first post-collection
print uses the successful transaction as described above. A previous successful print does not
authorize the next attempt. The returned identifiers must match the parcel being printed.
Sticker markup is absent until verification
succeeds; renderers also reject unknown status or inconsistent amount/status pairs.

The endpoint requires authentication, a permitted booking/payment/reprint workflow, the same company
and a source/destination branch (or company-wide parcel reader/head office), and the `sticker_print`
company module. Mobile now enforces that company module through the same server check. Existing
cashier-session and receipt-tax gates remain. Receipt-only printing follows its existing workflow
and never requires sticker verification. In a combined job, a sticker verification failure does
not suppress an otherwise valid receipt: browser, sequential desktop and parallel desktop paths
still submit the receipt and show the sticker error.
Verification creates no payment, booking, print-usage entry or handover; blocked stickers send no
sticker print job and no sticker usage log. Successfully printed mobile labels retain separate usage-log retry.

Original, automatic, duplicate, sequential/parallel desktop and mobile printing use these shared
rules; the successful cashier transaction exception applies to the first web/desktop sender print.
After payment is recorded, staff can retry from the completed-booking panel: fresh verification
supplies the current status/receiver amount instead of the completion-time snapshot. Existing paper
labels and older installed bundles cannot be changed by this code. Deploy the verification endpoint
before the new web/desktop bundle and mobile build; an absent endpoint blocks updated clients.

QA: print settled sender/receiver payments, full receiver-pay, settled split, and approved credit.
Block unpaid sender completion, unsettled split, credit without ledger approval, zero/invalid charge,
overpayment, unknown/legacy labels, deleted/cancelled and out-of-scope records, disabled module,
network/server failure and mismatched identifiers. Void a payment between attempts and confirm the
next attempt is blocked. Record the missing sender payment and retry without completing the booking
again. Repeat browser, desktop original/duplicate/parallel and multiple mobile copies; verify no
print job or usage log is created on failure and receiver balances/CS/QR remain correct on success.
Also collect a full sender payment and a split payment on Sender Payments and Create Parcel, then
confirm both sticker and receipt print without a secondary verification GET (including when that
GET would fail). Confirm full receiver-pay processing prints TO BE PAID and its acknowledgement.
Reprint after GHS 20 sender + GHS 10 receiver on a GHS 50 parcel with stored remaining balance
GHS 20: the sticker must print TO BE PAID 20, then PAID after the remaining GHS 20 is collected.
Repeat from Consignments, outgoing In Transit and the creation receipts panel, for browser and
desktop. Confirm a sticker verification failure does not cancel a valid receipt in a combined job,
and retry printing without collecting the payment again.
Also reprint a previously confirmed GHS 40 sender-paid parcel with an existing GHS 40 payment
and zero receiver balance: the database verifier must read GHS 40 paid and return PAID, including
historical records with a null `processedBy`. Check receiver and approved credit records as well.
Automated coverage includes `cashier-sticker-confirmation.spec.ts`, `sender-payment-printing.spec.ts`,
`parcel-receipt-print-content.test.tsx`, `parcel-sticker-payment.repository.test.ts`,
`parcel-sticker-payment.rules.test.ts`, `.service.test.ts`,
`parcel-sticker-payment-route.spec.ts`, `sticker-payment.test.ts`,
`thermal-sticker-template.test.tsx`, `sticker-html.test.ts` and completion sticker tests.

When `callSender` is true, portrait and landscape parcel stickers print a prominent black-on-white
`CS` mark beside the receiver block. Receiver name and phone remain visible. The mark is present
on original and reprinted stickers, in browser/desktop printing and the mobile to-be-paid print
dialog. Unflagged parcels have no CS mark. It means call the sender before handing the parcel to
the receiver; it does not remove the receiver contact or change payment status. QA: print and
reprint flagged/unflagged parcels in both orientations, check copies and receiver details, and
verify mobile printed HTML matches the stored final CS choice.

The mobile sticker header prints the Vipex company emblem beside the VIPEX PARCEL wordmark. Its
image is embedded in the HTML passed to the native print dialog, so it does not depend on a
network image request or printer access to application assets. If the shared logo PNG changes,
regenerate `apps/mobile/src/features/parcel-create/services/sticker-logo-data-uri.json` from
`src/assets/logo.png`. QA: print a mobile sticker and confirm the emblem appears in the preview
and on paper for one and multiple copies; check that the QR code and header remain legible.

### Portrait sticker layout

Web, desktop, and mobile render the portrait sticker across **100 × 100 mm** artwork with a
**2 mm** trim margin on each edge. The header contains the emblem, wordmark, complaints number, operator, issue time in
Ghana time, and a 21 mm tracking QR footprint with a white quiet zone. Portrait and landscape
stickers print the operator's name on its own line. Reprints show **DUPLICATE** in the header.
Missing issuer metadata shows `-`. Longer cashier names shrink and can end in an ellipsis.
Web and desktop use the active operator and print job timestamp. Mobile booking and related
self-service attempts use the signed-in operator and current print-attempt time on each retry.

The first row below the header puts the **destination** first, with pickup location and source
branch alongside it. The payment strip shows **PAID**, **CREDIT**, or **TO BE PAID** and includes the
amount and payment note when the receiver owes a balance. **HOME DELIVERY** appears below the
payment status for home deliveries. The receiver has a full-width outlined panel. The receiver
name prints up to 7.4 mm. A standard phone number prints at 8.2 mm on its own, or at 7.4 mm
alongside a second number. Long names and phone values use smaller type. The **CS** mark
appears beside the receiver heading when enabled.

The 23 mm bottom row shows **Parcel Details** beside a compact **Sender** section. Descriptions
wrap within their column and use smaller type for dense text. Pickup locations can wrap across four lines. Destination, source
branch and contact names can wrap across two lines. Longer values can end in an ellipsis. The
saved values remain complete. Blank location, contact and detail values show `-`, and a missing
source branch is omitted. Mobile prints one label per requested copy and validates the copy
count before generating HTML. Landscape stickers keep their existing layout, including the
single-line location with ellipsis when needed.

QA: preview and print paid, credit and to-be-paid labels on web, desktop and mobile, including
mobile self-service and an original and duplicate copy. Verify the operator's name prints without
a `Cashier:` prefix and each reprint still shows **DUPLICATE**. Use a 255-character parcel description
with a long pickup location and receiver name, two phones per contact where available, plus
**HOME DELIVERY** and **CS**. Check the last description line, the phone numbers, blanks in older
records, the QR scan, and the print display of unusually long names or locations. Confirm
two web or mobile copies produce two complete pages. Print on 100 × 100 mm branch stock at
actual size and verify the narrow trim margins, full-width receiver panel, and complete description.
Automated coverage in `thermal-sticker-template.test.tsx`, `portrait-sticker-text.test.ts`, and
`sticker-html.test.ts` covers content sections, compact type, separate telephone numbers, and
long descriptions, as well as copy and payment validation.

## QR codes and logos in print documents

All web/desktop receipt and parcel-sticker QR codes and mobile portrait sticker QR codes use
inline SVG with a white quiet zone and black modules. The SVG travels with serialized desktop
print jobs, including single, parallel, automatic, home-delivery, and duplicate jobs. Mobile
embeds the SVG directly in the native print document. Each code carries the parcel tracking URL.

Receipt, sticker, and printable-report headers embed the existing Vipex PNG artwork as a data URI.
The print window does not need to resolve a relative web asset path or fetch the logo over the
network. Browser and desktop printing wait for image/font readiness. A missing/broken image or
10-second loading timeout fails the print preparation instead of silently printing without artwork.
Native checks run before roll-height measurement and before dispatching a physical print job.

QA: preview and serialize paid/unpaid A5 receipts, partial payments, duplicates, home delivery,
58/80 mm roll receipts, and portrait/landscape stickers; assert each QR has vector modules and each
header has an embedded logo. Open the serialized document without an app origin and verify logo
loading and scan each QR to the exact tracking URL. Test failed and delayed image loads. Physical
printer/driver and QR-scan acceptance still require a branch hardware test. Include an original
and a duplicate from the mobile native print dialog in that test.

## Sender return payment receipt

After charged handover in **Receiver Cashier → Sender Returns**, select **Print Receipt**.
The receipt uses the standard VIPEX header, sender block, amount in words and tracking QR.
It shows the amounts collected on that return, with separate transport and
return-charge rows when both apply. **Receiver Cashier → Return Receipts** reprints the same
record with a **DUPLICATE** label. Paid returns with nothing collected have no receipt.
Use the workstation’s A5, XPrinter 80/58 mm vertical, or XPrinter 80 mm browser-style
profile. QA should compare extra-only, balance-only, combined and duplicate receipts
and verify that the paid amounts and total match the stored transactions.

## Xprinter browser-style receipts

For the wide acknowledgement/invoice design used by browser printing, select **Settings →
Printer Routing → Invoice / Receipt Printer → XP-80C** (or the installed receipt printer), then
choose **Xprinter — 80 mm browser-style receipt** and save on that workstation. This is a
separate choice from the stacked vertical receipt. Existing saved format choices are preserved.
The Windows driver must use the installed printer's 80 mm roll. No manual browser scale is
needed with this profile; in the browser dialog use the matching roll, no margins and 100% scale.

Paid invoices, acknowledgement notes, duplicate reprints and home-delivery receipts use 198 mm
wide artwork. Browser and desktop measure the artwork, rotate it **90 degrees to the left
(counterclockwise)**, and scale it across the roll after fonts and images load. Acknowledgement
notes and paid tax invoices use a 65 mm artwork area starting 3 mm from the header side, leaving
12 mm below the receipt when held for reading. Home-delivery receipts use a 70 mm artwork area.
Fitting is automatic in both clients. The measurement includes wrapped or
overflowing content before fitting. Roll length follows the scaled
artwork width with 2 mm clearance at each end. Desktop uses the matching custom paper size,
portrait orientation, no margins and 100% native scale, so the artwork is not scaled twice or
centered on an A5-sized sheet outside the roll. Single and parallel receipt jobs both use this
geometry. Missing/invalid artwork fails preparation; it never sends a cropped substitute.
The transform translates the rotated artwork down by its scaled original width so the left
rotation does not send the receipt above the page. Its four corners stay inside the printable
area, with at least 2 mm feed clearance. This replaces the earlier
clockwise rotation. Paper orientation stays portrait in the driver because the artwork itself
is rotated. Update both the web client and desktop build to apply the shared preparation.

On this profile, every receipt (sender-paid, receiver-paid and part-paid tax invoices, and
unpaid, credit and exempt acknowledgement notes) prints **TERMS AND CONDITIONS APPLY** on the left,
below the parcel details and tracking QR. The full compact **TERMS AND CONDITIONS** block prints in
the right column, directly below the **Total** box on tax invoices or below the payment status and
amount due on acknowledgement notes. No receipt on this profile prints a full-width terms footer:
that footer sat on the roll edge and was cut off. Paid tax invoices place the QR and full charge
breakdown alongside the parcel details. **Total** sits directly below VAT or the last applicable
tax row in the same box. The layout applies to originals and reprints. Exempt notes print the
exemption terms in place of the storage-fee term. A5 and vertical rolls keep their own terms
placement, with the terms in the footer.

QA: on the browser-style profile, print an original and a duplicate of a sender-paid, a
receiver-paid and a part-paid tax invoice. Verify both terms print in full under the **Total** box,
**Total** prints below the tax rows, and nothing is cut off at the roll edge. Print an original and
duplicate unpaid acknowledgement. Verify both terms print in full under the payment summary, the
amount due matches the parcel, and the tracking QR scans. Repeat with credit and exempt
acknowledgement notes. Check long party and destination names and verify the browser-style proof
fits on one 80 mm page. Compare A5 and 80 mm vertical to verify their footer terms are unchanged.

Deployment troubleshooting: desktop version **0.1.51** (published 21 September 2026) predates
roll-paper preparation and the left-rotation fix. The production Windows update feed still
advertised that version when checked on 19 October 2026. The hosted website can display the new
paper-format choice inside an older installed desktop shell; saving that choice does not update
its native printing code. An installer containing `prepareReceiptPaper` and the shared
`prepareLandscapeReceipt` must be published, installed and restarted before testing routed output.
Check the installed desktop version as well as the website deployment. Changing scale in printer
preferences alone cannot add missing native roll preparation.

The profile is local to web/desktop printing. Digital receipts remain A5; mobile sticker printing,
sticker routing/copies, A4 reports, payments and permissions are unchanged. This change addresses
the paper/layout mismatch that can leave only a strip of an A5 receipt visible on an 80 mm roll.
Windows driver behavior and physical output still require acceptance on the branch printer.

QA: save/reload this profile with XP-80C; print an unpaid acknowledgement matching the browser
sample, paid invoice, partial payment, duplicate, storage and home-delivery receipt. Confirm the
full border, logo, all customer/parcel/payment details and terms fit on one sheet, scan the QR,
and compare browser and routed desktop output. With the paper held in its feed direction,
the receipt header must be along the left edge, matching a 90-degree left turn; no narrow strip
of unrotated text or clockwise output is acceptable. Check compact and tall receipts keep the
extra footer clearance with the full border and total visible. Repeat with long names/details and a parallel
sticker job; confirm only stickers receive their chosen copy count. Switch back to A5 and each
vertical profile to verify their layouts. Test missing images, failed printer and cancellation;
no parcel/payment is resubmitted. Automated geometry/render checks do not replace XP-80C hardware QA.
Release QA: verify the installer was built from a commit containing both preparation functions,
install it on a workstation running 0.1.51, restart the app and confirm its reported version has
changed. Repeat the routed print test with the existing saved browser-style receipt preference.

## Xprinter vertical receipts

In desktop **Settings → Printer Routing**, select the installed Xprinter under **Invoice /
Receipt Printer**, choose **Xprinter — 80 mm vertical receipt** or **Xprinter — 58 mm vertical
receipt** under **Receipt Paper Format**, then save. Choose the paper width loaded in the printer;
printer names come from the operating system rather than a hard-coded model list. Install the
correct Xprinter driver and matching roll width in the operating system first.

The format is saved on this workstation. Existing workstations default to the A5 landscape
receipt. Paid invoices, unpaid acknowledgement notes, original/duplicate reprints, and home-delivery
receipts use a vertical roll layout with the existing recorded customer/payment/tax data, branding,
QR code, and terms. It reflows the content instead of rotating or shrinking the A5 sheet. The
80 mm layout has a 72 mm content area; the 58 mm layout has a 48 mm content area. Main/secondary
phone values and long names wrap without cropping. No payment or parcel state changes occur.

Desktop single and parallel receipt jobs use the selected receipt printer, a matching 80/58 mm
portrait custom paper size, no page margins, and 100% scaling. The native print window measures the
rendered receipt to set its roll length, adds 4 mm clearance, and prints all pages; invalid/missing
content or receipts longer than 2 m fail visibly rather than truncate. Browser print CSS uses the
selected receipt profile when present and the user selects the physical printer in the system
print dialog; its default sheet length is 297 mm. Stickers, ordinary A5 documents, A4 reports,
permissions, cashier-session gates, and sticker copy routing retain their existing behavior.
Mobile native printing does not use this desktop receipt profile.

QA: select an installed Xprinter and save each width; reload and verify selection persists. Print
an unpaid acknowledgement, sender/receiver payment, storage receipt, partial payment, duplicate,
and home-delivery receipt. Verify names/phones, all amounts/taxes, QR scan, orientation, and no
clipping or extra A5-width output. Test a parallel sticker/receipt job and ensure only the receipt
uses the roll format. Select A5 again and verify the existing landscape receipt. Clear routing and
verify A5 defaults. Confirm missing/offline printer and cancellation failures do not reprint or
alter recorded payments. Physical output still needs acceptance on each branch's printer/driver.

## Documents

| Document                 | Purpose                                                                                                  |
| ------------------------ | -------------------------------------------------------------------------------------------------------- |
| Parcel sticker           | Tracking and routing label attached to each physical parcel.                                             |
| A5 receipt/invoice       | Customer and transaction document containing parcel and payment details.                                 |
| A5 home delivery receipt | Per-parcel delivery document printed from Home Delivery Dispatch or Rider Assigned Parcels.              |
| A4 rider assignment list | All parcels in the selected rider's Current, History, or All view, including rows beyond the table page. |
| A4 consignment           | Saved source-to-destination parcel manifest that can be printed again.                                   |

The A5 document includes payer details where a payer differs from the sender or receiver.
Sender and receiver names on parcel documents come from names stored with the parcel, so later
customer profile edits do not rewrite historical receipts or consignment lists. Existing parcels
are backfilled in batches from customer names available when the backfill runs. Deploy the
new printing code after the backfill completes; see the rollout steps in
[Parcel operations](PARCEL_OPERATIONS.md).
The receiver cashier A5 receipt shows an **Ageing storage** line when storage was collected at
handover. The line reflects recorded storage payments only: an approved but not yet executed
storage clearance does not reduce it, so Receiver Cashier blocks storage collection while a
clearance is open (see [Parcel operations](PARCEL_OPERATIONS.md#storage-fee-clearance-reconciliation)). Its printed total adds the actual storage payment to the receiver's to-be-paid principal
payment. A previously paid parcel with only storage due still produces a receiver payment receipt
for the storage charge through the same A5 print flow. For any receipt with storage, the server
calculates the displayed tax components from the combined principal and storage collection using
the active tax profile, or the default Ghana rules, as with the home delivery receipt. This
receipt-only tax calculation is not saved; the storage payment remains a separate payment record.
With no storage payment, the existing principal receipt and its payment tax breakdown are used.
The separate storage payment is already included in daily cashier sales as a non-voided payment;
printing does not create another sale. If a required payment response lacks receipt amounts,
the client reports an error instead of producing an incomplete receipt. QA: print receipts for
principal only, storage only, and principal plus storage; verify the storage line, total, and
daily cashier sales against the recorded payments without double counting. Confirm the receipt
tax components use the combined amount when storage is present, and the existing principal tax
breakdown when it is absent.
Home Delivery Dispatch and Rider Assigned Parcels offer **Print** on each parcel row, including
current rider assignments and completed rider history. The print action
loads current amounts from a read-only, branch-scoped endpoint and produces one A5 document through
the browser or the configured desktop A5 printer. The receipt shows the parcel's remaining
receiver to-be-paid amount only when positive, plus the unpaid delivery fee. Sender-paid
principal and earlier payments are not printed as amounts due or previously paid on this
delivery receipt. A sender-paid parcel owes only the unpaid delivery fee; a receiver-paid or
partial parcel owes its remaining receiver balance plus the unpaid delivery fee. Voided fee
payments do not reduce the balance.

On **Rider Assigned Parcels**, staff select one rider and a Current, History, or All view,
then choose **Print List** to print an A4 list of every parcel returned for that rider and
view. Each row prints the booking code (the tracking code is not printed), parcel details,
receiver and phone, the collected home (doorstep drop-off) address, to-be-paid amount,
delivery fee, and an empty **Delivered** checkbox for the rider or dispatcher to tick by pen
when the delivery succeeds. Delivery status is not printed; the checkbox is a paper record
only and does not change any delivery state. A parcel with no collected address prints `-`.
The sheet header shows the rider name, view, print date, and parcel count, and the footer
shows column totals. It is independent of the table's page size. The button is disabled until the
selected rider's data has loaded and contains at least one parcel. This uses the existing
rider list response and `report-a4` browser or desktop print route; it makes no parcel or
payment changes. The per-parcel A5 **Print** action remains available. Mobile has no
rider assignment list print action.

QA: assign more than ten parcels to one rider and verify the printed list contains every
booking, not only the first table page. Verify each row shows the booking code without the
tracking code, the collected home address (or `-`), and an unticked checkbox large enough to
tick by pen, and that no status column is printed. Switch between Current, History, and All and
verify the printed mode, statuses, count, and totals. Switch riders and verify the
previous rider's parcels do not appear. Confirm empty or loading lists cannot print,
and check browser and desktop A4 output across multiple pages.

The home delivery receipt calculates the tax breakdown when opened from the amount due on
delivery: remaining receiver balance plus unpaid delivery fee. It uses the active company tax
profile, or the default Ghana tax rules if none is configured. The tax box shows the net price,
configured components, and the same amount due as the receipt total; no
receipt tax calculation is saved. A parcel outside the authenticated dispatch branch, a parcel
outside the address-collected/returned-to-office queue, or a parcel without an active doorstep
delivery fee cannot generate this receipt. Load or print failures show an error and leave parcel
and payment records unchanged. QA: print sender-paid, receiver-paid, and partial parcels; verify
fee-only and combined balances, with no sender payment shown; void a fee payment and confirm a
new print reflects the increased balance; compare
tax components against the active tax profile; print a current rider assignment and a completed
history row; check browser and desktop A5 printing.
For taxable principal payments, the A5 tax summary prints the configured tax components from the
payment response and any recorded nonzero component even if its configured-key list is absent.
This applies to original and duplicate sender- and receiver-paid receipts. An unset VAT, GETFUND,
NHIL, or COVID component is not printed as a zero row.
If no company tax profile is configured, the payment service applies the default Ghana tax
calculator.
Paid sender and receiver receipt flows now require the payment response to include its tax
breakdown before creating the receipt; they fail visibly instead of printing a paid receipt with
silently substituted zero tax values.

Web and desktop **Reprint Receipt** actions in Processed Parcels and Outgoing In Transit load the
saved, non-voided sender principal payments before printing a paid A5 receipt. Their recorded
gross and tax amounts are summed and used for the reprint; delivery fees and recipient payments are
not included. The tax rows reflect the components actually charged on those payments, rather than
the tax profile currently active. A reprint carries a conspicuous `DUPLICATE` label below the
document title, including when the document is a to-be-paid acknowledgement note. The original
receipt is unchanged. Sticker reprints also carry `DUPLICATE`, printed in the header under the
VIP PARCEL wordmark (portrait and landscape) rather than inside the status box, so it does not push
the Parcel Details row off the sticker. If a paid receipt's recorded payment or tax data
cannot be loaded, reprinting is cancelled with an error instead of producing a receipt with missing
tax. A no-payment acknowledgement note can still be reprinted. The receipt's original issue date
is retained; no new payment or tax calculation is saved.

QA: Render the shared A5 template with sender- and receiver-paid data in original and duplicate
mode, including a payment response without component keys, and compare each nonzero tax row with
the payment record. The current Processed Parcels and Outgoing In Transit reprint actions cover
sender principal payments; delivered receiver-paid receipts can also be reprinted from Receiver Cashier. Reprint a
sender-paid and partial-payment receipt and compare gross, net, and each tax row with
the non-voided payment records. Confirm `DUPLICATE` appears in browser and desktop A5 output, but
not on the original. Change the active tax profile and confirm an existing receipt still shows its
recorded nonzero components. Reprint a to-be-paid note and confirm the label appears. Deny the tax
request or remove the payment from a paid parcel and confirm no incomplete receipt prints. Verify
sticker-only reprints still work.

**Receiver Cashier → Delivered → Reprint Receipt** prints a duplicate of the recorded receiver
principal and storage collection for an office-delivered parcel at the cashier's branch. It uses
the saved non-voided payment gross amounts and tax columns; sender payments, delivery fees, and
other miscellaneous charges are excluded from the receipt total. The office confirmation date is
retained. A missing/voided payment, missing confirmation date, failed request, or ineligible parcel
cancels printing visibly. No payment, delivery, or tax write occurs. The existing cashier-session
and desktop receipt-paper routing apply; mobile has no equivalent screen.

### Credit printing and historical repair

System Admins can now run the trace, conflict scan and guarded repair from **Technology →
Maintenance Scripts** (`/settings/maintenance`). Enter the booking code, preview, confirm no cash
was received, and execute. The server uses the same repair functions as the CLI and records the
logged-in admin. See [System Maintenance Scripts](SYSTEM_MAINTENANCE.md) for role access and QA.

A credit booking is a charge to the customer's account, not cash collected by the parcel cashier.
Cashier-created credit bookings now proceed directly to Processed. A legacy CREATED credit parcel
has zero cash due at Sender Payments; confirming and printing creates no principal payment. The
payment service rejects principal collection for any saved CREDIT parcel before payment/tax writes,
so stale web, desktop, mobile and direct API requests cannot repeat this error. Delivery/storage
fee collection retains its existing rules. Credit booking requests cannot also include a sender
payment or receiver balance. Credit repayments remain in the customer credit ledger.

Credit receipt output is an acknowledgement with **PAYMENT STATUS: CREDIT**, the original amount
charged to the sender's account, and a notice that no parcel payment was collected. It does not
claim the recipient must pay that amount and does not print a paid tax invoice. This applies to
A5, landscape 80 mm and vertical 58/80 mm receipt layouts. The original creation selection remains
sticker-only for credit, while explicit receipt/reprint selections can print the acknowledgement.
Credit stickers always use the server verifier rather than a locally fabricated PAID confirmation.

Receipt reprints always reload active non-credit sender principal payments and recorded tax.
When none exist for a CREDIT parcel, the endpoint explicitly identifies credit with zero payment
amounts. When a genuine recorded parcel payment exists it remains evidence of payment until
reconciled. Network/permission failures cancel receipt reprints. Customer-account repayment
allocations are separate from parcel payment rows; these acknowledgements describe the original
credit booking, not an account balance or an account-payment receipt.

Read-only production trace on 2026-10-26 for **AO4858124I** found a GHS 50 credit charge at
18:57:13 UTC on 2026-10-24 and a GHS 50 cash principal row at 19:00:40 UTC. The customer confirmed
that printing created the cash row and no cash was received. That row explains the verifier's
PAID result. Its GHS 8.33 tax item was unfiled with no posted journal, and the credit charge had no
repayment allocation. A read-only repair dry run passed. No production repair was applied.
The same company scan found a second credit/cash conflict, **SO2981368C**. Its cash receipt
requires separate confirmation before repair; the presence of both records alone does not prove
that its cash collection was erroneous.

Use `scripts/trace-credit-parcel.ts <booking-or-tracking-code>` for a bounded, read-only trace.
`--scan-company <company-id>` lists up to 200 current credit/cash conflicts with a total count;
each candidate requires evidence that cash was not received before repair. Do not bulk-void real
collections. Both scripts use only the configured `DATABASE_URL` and do not print its credentials.

The guarded repair script needs only the booking code and defaults to a read-only
connection/transaction. It discovers the company, the single active cash principal payment and
the amount from the saved parcel; it checks the matching sender credit charge before any write.
Dry run for this case:

```sh
bun run scripts/repair-credit-print-payment.ts AO4858124I
```

After reviewing that output and confirming no cash was received, apply with:

```sh
bun run scripts/repair-credit-print-payment.ts AO4858124I --apply --confirm-no-cash-received
```

Customers only provide the booking code; support runs this command with database access.
The default audit attribution is system maintenance (`actor_user_id`, `voided_by`, and native
tax-audit user IDs are NULL), with `executionSource: "maintenance-cli"` and
`actorAttribution: "system-maintenance"` in audit metadata. The script never attributes the repair
to the original cashier automatically. Operators can optionally pass `--actor-user-id COMPANY_USER_ID`
to attribute it to a validated company user, or `--reason 'explanation'` for a custom reason.
The earlier `--company`, `--payment-id` and `--expected-amount-psw` arguments remain optional
constraints for operators; they are not information required from customers. A booking code
matching multiple parcels/companies is refused until its scope can be established.
Apply runs one serializable transaction, locks the parcel,
payment, credit charge and tax items, soft-voids the exact cash row, excludes its unfiled tax item,
and writes the native tax exclusion audit plus an audit record containing the original payment/tax values. It preserves transit,
the original credit charge, and parcel balances. Repeating the same repair makes no new changes.
Missing/mismatched company/code/amounts, extra active principal rows, credit allocations, reviewed
or filed tax, tax periods, posted payment journals, saved daily cash confirmations, or a different
prior void abort the transaction for Accounts review. Audit failure also rolls everything back.
Deploy the prevention fix before running a reviewed repair, then reprint the corrected documents;
existing paper labels and old application bundles do not change automatically.

QA: create a GHS 50 credit booking and print/reprint stickers and receipts repeatedly; assert no
cash payment or tax item is created and CREDIT remains visible. Confirm a legacy CREATED credit
parcel without collecting cash, and submit a stale positive-amount collection request (409, no
financial writes). Repeat paid cash, receiver-pay, split, storage and delivery-fee workflows.
Check credit A5/landscape/58/80 mm duplicates, CS/QR, missing payments, request failures and retry.
Automated coverage: `credit-parcel-printing.spec.tsx` and existing sticker/receipt scenarios.
`credit-print-repair-script.spec.ts` requires `CREDIT_PRINT_REPAIR_TEST_DATABASE_URL` pointing only
to the dedicated local `127.0.0.1/vipex_credit_print_repair_test` database; it exercises dry-run,
booking-code-only discovery/apply, system audit attribution, ambiguous-code rejection,
atomic repair, idempotency, unsafe-state rejection and rollback on audit failure. It refuses
production URLs and is skipped without that explicit test URL.
`credit-parcel-collection.spec.ts` runs the real booking and payment services with
`CREDIT_COLLECTION_TEST=1` and `TEST_DATABASE_URL` set to an empty local
`vipex_cashier_attribution_test` database. It verifies credit creation, rejection of the phantom
cash request and generic principal creation, no-amount confirmation/retry, and rejection of mixed
credit/cash booking requests. The fixture refuses other database names or remote hosts.

**Existing storage-tax mismatch:** the original receiver handover flow computes a combined
principal-plus-storage tax box for printing but does not persist that combined breakdown.
Storage payments are recorded as `OTHER` with zero tax. Therefore storage-inclusive duplicates
show the tax actually saved on the payments, which can differ from the tax box on the original
print. Historical combined tax cannot be recovered exactly from those records; reprinting does
not substitute the currently active tax profile. The collected storage and gross total remain
available. Second-receiver handover names are used when second-card evidence was saved; without
that evidence, the main receiver name is shown because the handover target is not persisted.

All explicit parcel reprint actions mark the output **DUPLICATE**: paid receipts, unpaid
acknowledgement notes, portrait/landscape stickers (including every selected copy), and saved
consignment manifests from Previous Consignments. Original prints retain their existing labels.
The shared receipt selection menu always renders duplicate output. Printing again from the
latest-booking receipt card also marks the copy once the first print completes. Browser and desktop
print paths share the marking; 58/80 mm roll receipt layouts retain the duplicate header.

QA: reprint receiver principal-only and storage-inclusive receipts and compare each amount and tax
column with the active payment records. Test fully sender-paid parcels with storage-only
collection and missing/voided receiver payments. Verify the original handover date, DUPLICATE on
both sticker orientations and all copies, sender and receiver receipts, acknowledgement notes,
and saved consignment manifests. Print again from the latest-booking card and verify DUPLICATE.
Confirm original documents remain unmarked. Check A5 and
58/80 mm receipt output, cancellation, offline printers, and retry behavior on branch hardware.

All A5 payment receipts and receiver acknowledgement notes print the authenticated cashier's name
in the header. This applies to sender payment, receiver payment, to-be-paid acknowledgement, and
home-delivery receipt flows; if no cashier identity is available, the header shows `-`.
The shared A5 header uses the same checked-in logo data URI as mobile stickers. Bun and web builds
can both resolve this JSON asset without a bundler-specific image query. Browser print previews and
standalone desktop print jobs therefore do not need to resolve a separate logo URL. If the source
logo changes, regenerate the shared data URI from `src/assets/logo.png` before building.
This applies to original sender- and receiver-paid receipts and to duplicate rendering of either
payer type. QA: print original sender- and receiver-paid receipts in browser and desktop modes;
reprint a sender receipt and verify the logo and `DUPLICATE` label. Verify duplicate-mode receiver
rendering with the template test. A failed image load must not be mistaken for a successful print
verification; check the preview or physical paper.

Both sender payment receipts and receiver acknowledgement notes include these terms:

- Parcels not collected within two weeks will incur a daily storage fee of GH₵2.
- Information collected will be used only for the intended purpose and handled in accordance with applicable data protection requirements.

The shared A5 receipt header also lists Techiman (`0559085369`) and Tamale (`0502638678`) contact numbers.

## QR Print and Stock Standard

Parcel QR codes require an opaque white background with an uninterrupted white quiet zone on all
four sides. The printed QR uses solid black modules, no center logo, Q-level error correction, and a
larger physical footprint on parcel stickers. Blue, dark, transparent, patterned, or reflective
stock must not occupy the QR area: thermal printers cannot print white ink to correct dark stock.
The parcel sticker must not print a booking or tracking code directly beneath the QR. Manual lookup
remains available in the receiving application when a QR cannot be scanned.

New parcel stickers must use white label stock or stationery with a factory-produced opaque white
QR panel. For blue stickers already in circulation, staff must completely cover the old QR with a
white QR-only overlay label of at least 30 mm square, or use manual code search. Do not place clear
tape or glossy wrapping over the QR because glare can hide finder patterns.

## Intended Sticker Copy Rule

Mobile **Complete & print sticker** asks for a positive whole number of copies (default one),
generates one label page per copy, and passes them together to the phone print service. The
printed label includes the tracking QR, destination, sender, receiver, and receiver amount due.
No code appears directly under the QR. The QR has a white quiet zone and Q-level error
correction. If the native print dialog fails after creation, mobile keeps the completed booking
and exposes a retry button for the same sticker; it does not create another parcel.
After the phone print service accepts the job, mobile records the selected copy count in sticker
usage. If usage logging fails, mobile offers **Retry Print Log** without printing another label.
On Android, the print service reports that the job was queued; physical printer failure must be
checked on the device. On iOS, cancellation keeps the print retry available.
The Android build overrides the native print library's obsolete compile SDK with the app's
configured SDK; the library cannot compile against the removed Android 31 SDK otherwise.

QA: choose one, two, and larger whole-number copy counts; reject empty, decimal, zero, negative,
infinite, or unsafe values. Confirm the phone print preview has one 100 × 100 mm label page per
copy and that a device print service can reach the paired printer. Simulate print failure and
retry without a second booking. Test the QR with a scanner on actual white label stock.

This is the canonical requirement for every sticker-print entry point across the entire application:

- The user specifies the number of sticker copies to print.
- The value must be a positive whole number: `1, 2, 3, ...`.
- There is no application-defined maximum and no `1–20` restriction.
- The default is one copy.
- Every copy is the same sticker for the same parcel and tracking code.
- A multi-parcel transaction has a separate copy quantity for each parcel.
- Sticker quantity does not change the number of A5 documents; an A5 print remains one copy unless a separate A5-copy feature is introduced.
- Clients must not silently clamp, replace, or reduce the requested value.
- Device or operating-system limits can still cause a print failure; that failure must be shown to the user.
- There are no workflow exceptions: if an area can print or reprint a sticker, it must allow the user to enter the sticker copy quantity before submitting the print job.
- This requirement applies to web, desktop, mobile, present workflows, and any future sticker-printing workflow.

Validation must reject empty, zero, negative, decimal, non-numeric, infinite, and unsafe numeric values. The server audit endpoint must validate the same positive-integer contract.

## Universal Availability

Sticker quantity must be implemented as a shared capability and used everywhere a sticker can be printed. It must not be implemented only on selected pages or independently with different limits.

Before a sticker-printing change is considered complete, the implementation must inventory every call site that renders, previews, queues, routes, prints, or reprints a sticker and confirm that the chosen quantity is preserved end to end.

## Known Sticker Areas

| Workflow                        | Required behavior                                                |
| ------------------------------- | ---------------------------------------------------------------- |
| Parcel creation                 | Choose sticker copies before printing each newly created parcel. |
| Sender payment                  | Choose sticker copies alongside the existing print decision.     |
| Receiver payment or completion  | Choose sticker copies when a sticker is printed or reprinted.    |
| Processed consignment reprint   | Enter any positive whole number, not a capped selector.          |
| Parcel details or other reprint | Use the same shared quantity control and validation.             |
| Desktop parallel print          | Pass the chosen quantity to the sticker printer job.             |

This table records known workflows but is not an exhaustive allowlist. Any sticker-print entry point discovered elsewhere is automatically subject to the same requirement.

## Shared Implementation Contract

- Use one shared quantity input, parser, and validation contract across sticker workflows.
- Keep the selected quantity in the print request until it reaches the browser page generator or native printer job.
- Never replace the selected quantity with a hardcoded `1` in a wrapper, fallback, parallel-print helper, IPC bridge, or audit call.
- New sticker-print entry points must adopt the shared capability before release.
- Automated coverage should fail when a sticker print path omits the quantity or introduces an application maximum.

The quantity control should be a numeric text or number field that permits direct entry. A fixed dropdown is unsuitable because the valid range is intentionally unbounded.

## Current Implementation Status

The repository does not yet meet the intended rule everywhere.

| Area                              | Current state                                  | Gap                                                                 |
| --------------------------------- | ---------------------------------------------- | ------------------------------------------------------------------- |
| Processed-consignment reprint     | Accepts any positive whole-number quantity.    | Implemented on web and desktop.                                     |
| Parcel creation                   | Manual print exposes per-parcel quantity.      | Automatic post-submit print still defaults to one.                  |
| Sender payment                    | Manual print exposes and passes the quantity.  | Automatic post-payment print still defaults to one.                 |
| Desktop parallel sticker/A5 print | Passes and logs the selected sticker quantity. | Implemented for the shared sender-payment print path.               |
| Audit logging                     | Sticker usage endpoint accepts a copy count.   | Log the requested successful quantity consistently from every path. |

This table is a documented implementation mismatch, not permission to retain the current cap.

## Online Copies (Digital Receipts)

Digital receipt links (module `digital_receipts`) show a server-rendered copy of the **same templates**:
`InvoiceA5Template`, which falls back to `ToBePaidReceiptA5Template` for the unpaid acknowledgement
note, and `HomeDeliveryReceiptA5Template`. They are rendered with the A5 landscape page style.

Template props are produced by shared mappers used by both the print dialogs and the server:
`buildInvoiceA5Props`, `computeParcelReceiptTax` and `buildHomeDeliveryReceiptA5Props`.
Changing what a printed receipt shows therefore changes the online copy too.

The online copy is always A5 (ignores the station's roll-paper preference), is not marked DUPLICATE,
and shows no cashier name. See [Digital receipts](DIGITAL_RECEIPTS.md#parity-with-the-printed-copy).

## A4 documents: letterhead and page flow (2026-12-11)

Every A4 print in the web and desktop apps starts with the standard ViPex letterhead. The letterhead shows the logo, **VIPEX COMPANY LTD** and the line "Complaints: +233 27 501 9133 · www.vipexparcels.com" over a rule. The document's own title and details follow it. Long documents run onto as many A4 pages as they need. Table headers repeat on each page where the document already asks for that.

Before this change, the app's one-screen layout style (`html, body { height: 100%; overflow: hidden }` in `src/index.css`) was copied into the print frame. That style cut every list after the first page; for example, a 594-parcel rider list printed one page.

How each print path gets the letterhead and the page flow (`src/shared/printing/a4-letterhead.ts`):

| Print path                                                                                                                             | Covers                                                                                                                                                                                  | How                                                                                                                                                                             |
| -------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Browser print of an A4 document (`useRoutedDocumentPrint` with `report-a4`, or `useManagedReactPrint` with the `report-a4` page style) | Rider assigned list, consignment sheet, call queue, report print preview, Reports Center, daily parcel audit, audit evidence, daily cashier sales, outstanding debt, A4 report template | `insertA4Letterhead` adds the letterhead and `A4_FLOW_STYLE` to the print frame before it prints                                                                                |
| Desktop print with layout `report-a4`                                                                                                  | The same documents in the desktop app, plus accounting reports and internal transfer slips                                                                                              | `printViaDesktop` passes the HTML through `withA4Letterhead`                                                                                                                    |
| HTML print windows                                                                                                                     | Accounting report print, internal transfer slip, parcel document print                                                                                                                  | `withA4Letterhead` on the HTML before it is written                                                                                                                             |
| Printing a page from the browser (Print buttons that call `window.print()`, or Ctrl/Cmd+P)                                             | Dashboard, audit report, parcel analytics, WhatsApp spend and any other page                                                                                                            | `PrintLetterhead` in `ContentScroller`, hidden on screen. Print CSS in `src/index.css`, scoped to the app document, hides the navigation and releases the fixed-height scroller |

Not changed:

- Stickers, A5 invoices and receipts, roll receipts and payslips keep their own headers and page sizes.
- The branch self-service QR poster prints only its card, as before.
- The letterhead is added once per document, even when two paths meet (for example, a desktop print of a document that already has it).

QA:

1. Print the rider assigned list for a rider with more than 100 parcels in History. The preview shows several pages, every parcel is listed, the letterhead is at the top of page 1, and the column headers repeat on each page.
2. Print a consignment sheet, a Reports Center report and the daily parcel audit, in the browser and in the desktop app. Each shows the letterhead once, above the document title.
3. On the dashboard, press Print. The preview shows the letterhead and the dashboard without the sidebar, header or rail, across as many pages as needed.
4. Print a sticker, an A5 receipt and a roll receipt. Nothing changes: there is no letterhead and the paper size is the same.

## Browser Printing

Browser printing renders the sticker document into printable pages. For `N` copies, the sticker page must be repeated `N` times in the print document. The print preview remains the final browser-controlled confirmation.

The application must:

- Build the correct number of identical sticker pages.
- Keep page size and label layout unchanged for every copy.
- Avoid duplicating the A5 document when only sticker copies were requested.
- Report rendering or print-window failures without changing parcel state.

## Desktop Printing

The desktop application can route sticker and A5 jobs to different configured printers. The sticker job must carry the selected `copies` value; the A5 job remains independent.

Parallel printing should:

1. Resolve the mapped sticker and document printers.
2. Submit both jobs without making one wait unnecessarily for the other.
3. Pass the requested copies only to the sticker job.
4. Return the result of each job independently.
5. Show partial success, such as sticker printed but A5 failed.

Printer routing settings determine the destination printer, not the number of copies.

## Print Availability

After parcel creation, printing is available only when the workflow and account permit it. Sending and full cashiers collecting sender payment require the relevant payment permission and an active session. Reprinting remains a separate permission-controlled operation.

Print permission must be enforced independently from parcel creation permission.

Saved A4 consignments can be retrieved from `/parcels/consignments/history` using a single date or
inclusive date range. Reprinting requires `CanReadConsignments`; agency users are limited to
consignments created from their authenticated branch, while head-office users may filter across
company branches. The document is reconstructed from active saved consignment items and uses the
same routed browser/desktop A4 print path as the initial print.

## Audit Logging

Sticker print usage is recorded through `POST /v1/shipments/parcels/sticker-prints`. The record stores company, branch, parcel, booking, tracking number, actor, number of copies, and print time.

Rules:

- Log only after the application receives a successful print result.
- Store the actual sticker copies submitted successfully.
- Do not log A5 copies as sticker copies.
- A retry is a new print event and should be recorded separately after success.
- The Sticker Print Usage report aggregates these events for operations and audit review.

## Error Handling

- If the parcel was created but printing failed, keep the creation success and offer reprint.
- If one desktop job succeeds and the other fails, show both results explicitly.
- Do not log a failed or cancelled print as successful usage.
- If usage logging fails after a successful physical print, show a non-destructive warning and allow an auditable retry strategy; do not print another copy automatically.
- Never convert an invalid value to one without telling the user.

## Acceptance Scenarios

- Print on approved opaque white stock and scan from several Android devices under normal and dim
  branch lighting.
- Confirm the QR has a white quiet zone, no logo over its modules, and no clipping at label edges.
- Confirm portrait and landscape stickers contain no human-readable booking or tracking code below
  the QR.
- Reject blue or dark stock without an opaque white QR panel; verify an existing blue label can be
  recovered with a white 30 mm overlay label or manual code entry.
- Print 1, 2, 20, 21, 100, and another user-entered positive whole number.
- Reject 0, negative, decimal, blank, text, infinity, and unsafe numeric input.
- Browser print produces exactly the requested sticker pages and one A5 page.
- Desktop sticker job receives the exact chosen copy count while A5 remains one.
- Each parcel in a multi-parcel booking can have a different copy count.
- Every sticker entry point found in the web, desktop, and mobile code inventory exposes and preserves the same quantity behavior.
- Cancelled print creates no successful usage entry.
- Successful reprint creates one usage event with the correct copies.
- Partial desktop success is reported and audited only for the successful sticker job.
- A portrait to-be-paid sticker reserves at least 11 mm for Parcel Details, keeps the complete value
  inside the outer border, and leaves bottom cut clearance on the 100 mm stock.
- Test parcel-detail values at short, medium, and maximum supported lengths on both browser and
  desktop printing; no label or value may be clipped by the next row or the paper cut boundary.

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

Legacy zero-charge corrections remain pending until an independent staff member approves them.
Approval sets the positive charge and CREDIT method and posts sender credit atomically. Sticker
verification then confirms the posted charge before printing CREDIT. Customer debt repayments
retain the booking/receipt CREDIT classification and do not create a duplicate cashier sale.
Existing ledger adjustments remain included in sticker verification. See
[Customer credit workflows](CUSTOMER_WALLET_CREDIT_MODULE.md).

## Exempt Parcels and Staff Recipients

Family, Friends, Director and Staff customers qualify new parcels for full charge exemption when either the sender or receiver has that type. Transport, delivery, storage and every other charge remain zero. Only Staff parcels require an active destination-branch HR employee as Receiving staff. Updated web/desktop and mobile booking and self-service completion support the selection; stickers show EXEMPT and the preserved staff name while keeping the office contact number. Historical unclassified zero charges remain distinct. See [Customer charge exemptions](CUSTOMER_CHARGE_EXEMPTIONS.md) for current rules, permissions, failure cases, migration rollout and QA.

## Frontline sticker and POS receipt layouts

In portrait and landscape parcel stickers, the source branch receives its own prominent line
when known. Home-delivery parcels include a bold **HOME DELIVERY** instruction. CS prints as
a larger, high-contrast badge beside the receiver section. The receiver name and phone remain
the actual receiver's details regardless of CS. Web, desktop and mobile use the same parcel flags.

Staff at either end of a shipment can reprint its sticker from the canonical parcel record.
The print retrieves current customer details, uses the existing sticker module and payment checks,
and marks the label **DUPLICATE**. The separate **Print return sticker** action uses the stored
return tag, direction and charge. Its QR contains the return tag for internal lookup.

The 58 mm and 80 mm POS receipts place the two disclaimer lines directly beneath Terms and
Conditions, grouping the three lines as one print block. A5 receipts keep their existing templates.

QA covers CS with different sender and receiver names and phones, long names and branch labels,
home delivery, sender and destination reprints after a name correction, and repeat return-label
printing. Verify the disclaimer on both POS widths and compare with the A5 layout.
