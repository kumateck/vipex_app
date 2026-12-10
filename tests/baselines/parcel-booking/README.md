# Parcel booking baselines (B-51)

Captured on 2026-11-12, before any change to the booking form (`/parcels/create`). Environment:

- worktree `feat/vipex-design-system-v2`, with the booking code unchanged from `main`;
- backend on the testing database (`vipexdevdb`);
- branch Kumasi, user Frontline, with an open cashier session.

Every booking uses fake customers: sender `0999000101` and recipient `0999000201`. Each goes to Accra, Circle, with parcel details starting `BASELINE TEST`.

| Case | Parcels | Payment                                             | Charges (GHS) | Files                                                                                              |
| ---- | ------- | --------------------------------------------------- | ------------- | -------------------------------------------------------------------------------------------------- |
| 1    | 1       | Receiver pays on pickup                             | 25            | `case1-single-receiver-pays-*` (also the two `POST /v1/customers` that created the test customers) |
| 2    | 1       | Sender pays now, cash, Pay and Print                | 30            | `case2-single-sender-pays-*`                                                                       |
| 3    | 3       | Receiver pays on pickup                             | 15, 10, 20    | `case3-three-receiver-pays-*`                                                                      |
| 4    | 3       | Sender pays now, cash, Pay and Print (GHS 25 total) | 12, 8, 5      | `case4-three-sender-pays-*`                                                                        |

## Files

- **`*-calls.json`:** every non-GET `/v1` request the page sent, with its body, status and response body, in send order. A temporary in-page `fetch` recorder captured them without changing any request.
- **`*-print-N.html`:** the `<body>` of each document react-to-print sent to the printer: the sticker and invoice for parcel N.
  - The `<head>` is dropped because it only holds copies of the app's stylesheets, which the redesign changes on purpose.
  - The print call was intercepted, so nothing reached a printer.

## What a post-migration run must match

1. **Requests:**
   - The `create-with-parcels` body must be the same, field for field, ignoring the generated IDs (`senderId`, `receiverId`, `destinationId`, `pickupLocationId`, `chargeAgentUserId`, `parcelId`).
   - The `collect-sender-and-process` bodies must match (`parcelId`, `amountCedis`, `method`).
   - The `sticker-prints` bodies must match (`bookingCode`, `trackingCode`, `copies`).
2. **Calls:** the same number of each call, and the same printed documents per parcel. Case 4 sends one payment call per parcel, in parallel, so their order varies: compare them sorted by `parcelId`.
3. **Printed bodies:** they must match after replacing the per-booking values: tracking code, booking code, QR payload, and the printed date and time.

To repeat a case after the migration, book it with the same inputs and capture it the same way. Then diff the normalised JSON and HTML against these files.

## Observed behaviour worth knowing (unchanged, also on `main`)

- **Print after submit:** cashiers who could collect sender payments couldn't untick it (`use-parcel-create-print-preference.ts` re-ticked it). Fixed on 2026-11-13; the baselines were captured with it ticked, so re-runs should keep it ticked.
- **Sender payment:** "Pay and Print" sends one `POST /v1/payments/collect-sender-and-process` per parcel, not one per booking.
- **Receiver pays:** the booking sends `paymentResponsibility: 1`, `senderPaymentCedis: 0` and `plannedToBePaidCedis` equal to the charge. Sender pays now sends `paymentResponsibility: 0` and `plannedToBePaidCedis: 0`.

## Results after B-51 (2026-11-12)

The booking page moved to `FormPage`, with a fixed action bar, a server-error banner and the unsaved-parcels prompt. The four cases were run again with the same inputs. The test customers already existed by then, so there were no `POST /v1/customers` calls. `compare.py` reported, for every case:

- the requests identical (2, 3, 4 and 7 calls);
- every printed body identical after normalising.

To compare a future run:

```bash
python3 -I tests/baselines/parcel-booking/compare.py tests/baselines/parcel-booking <after-dir> case1-single-receiver-pays
```
