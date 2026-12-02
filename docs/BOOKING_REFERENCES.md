# Booking references

## Format and operational behavior

Once reference issuance is activated, each new parcel receives its own 10-character code in
the form `BLLMNNNNNA`. For example, `KAJD58327R` identifies Kumasi (`K`), Anloga Junction (`AJ`),
December (`D`), five random digits and a final random letter. The branch code is the first
alphabetical character of the branch name, uppercase. Tamale and Techiman both use `T`.
`BLL` is reserved globally, across companies and across branches that share an initial.

The server uses the booking timestamp in Africa/Accra. January through September use `1`–`9`,
October uses `O`, November uses `N`, and December uses `D`. The final five digits and letter
come from cryptographically secure random draws. Leading zeroes are significant. The format
validator is `^[A-Z]{3}[1-9OND][0-9]{5}[A-Z]$`.

Staff bookings on web, desktop and mobile use the same issuer. One checkout containing multiple
parcels issues one code per parcel. Updated clients send a request ID and reuse it when retrying
the same submission from an open form. A completed request returns the saved response and any
assigned codes. Reusing an ID for different inputs returns HTTP 409. A new request needs a new
ID. Staff self-service completion uses the draft ID. When an app closes during an uncertain
submission, staff can look up the parcel before opening a new booking form.

The public tracker uses the separate tracking code, rate limits lookups and excludes private
parcel data. Receipts, notification delivery, reporting, transfers and receiving use saved parcel
identifiers. A receiving scan that matches multiple historical booking codes requires the
parcel's unique tracking code. [Public parcel tracking](PUBLIC_PARCEL_TRACKING_API.md)

## Branch and Location Management

Branch Management displays the derived branch code. Location Management shows the branch and
location codes and the combined prefix beside the telephone and service flags. The location
editor previews the prefix and a sample booking code. Suggestions try word initials, then
other letters in the location name. If those combinations are taken, an administrator can
approve the suggested fallback or enter another available two-letter code. The availability
check is advisory. Saving reserves the prefix, and a competing save returns HTTP 409.
New branch names and renames require at least one letter supported by the A–Z code format.

An approved location prefix stays current through a location name change. After the first
issuance it cannot be edited. If the branch name changes its initial, new bookings at the
affected location are blocked until an administrator with `CanUpdateLocations` and
`CanUpdateBranches` explicitly approves a new prefix in the location editor. This retires the old
prefix and keeps permanently reserved codes tied to their original branch and location. Deleting
a location retires its prefix. Even an unused retired prefix remains reserved.

## Data guarantees and historical references

Migration `0103_booking_reference_registry` preserves the exact value on every existing parcel.
The registry backfills each distinct nonempty normalized value, including deleted parcels and
values shared by multiple historical parcels. Normalization uppercases and removes whitespace.
Duplicates remain individually visible under their original parcels. The earlier allocator used
a separate branch prefix, with no lifetime database constraint on the parcel booking code. Older
references can be shorter, longer, or repeated and remain valid after deployment.
References physically purged before migration are outside the live audit. Include any retained
archive or backup of purged references in the preflight reconciliation before cutover.

New allocations reserve one normalized code in PostgreSQL and bind it to the parcel ID,
company, originating branch and location, approved prefix, format version and issuance time.
The parcel insert claims that reservation in the same transaction as the booking and request
result. Database triggers enforce one claim and reject direct edits to an assigned booking code.
Moving, cancelling or deleting a parcel leaves its reservation and issued origin in place. The
issuer retries collisions up to 16 times. If it cannot reserve a code, the request returns
HTTP 503 and its writes roll back. A sending location without a valid current prefix returns
HTTP 409. A missing required request ID returns HTTP 400.

## Rollout and recovery

1. Run the read-only preflight on the target database using a read-only connection. Review the
   counts for exact duplicates, normalization variants, blank values and unexpected formats.
   Use `audit --sample` to include up to 100 affected parcel IDs and their saved codes in an
   internal reconciliation report.
   Review the returned company and location IDs for all eight proposed mappings, especially the
   two branches using `TVT` and `TMK`. Document exceptions with operations. Reconcile ambiguous
   records using tracking codes and retain the original printed references.
2. Apply migration `0103`, then deploy the compatible backend and update web, desktop and mobile
   clients. The migration reserves history immediately and leaves the existing issuer active
   during preparation. Run the audit again and check that `unreserved_references` is zero.
3. In Location Management, approve the verified mappings and configure every active sending
   location returned under `blockedSendingLocations`. Confirm users have a sending location on
   their booking session. Test a staff booking and self-service booking in staging. Activate only
   after the clients and operators are ready. Activation refuses missing or mismatched sending
   prefixes and incomplete registry coverage.
4. Keep migration `0103` and the registry in place. If issuance needs to stop after activation,
   use `pause`. New parcel writes then return a service error, while existing parcels can still
   be read or processed. Repair and run `activate` to resume the same format. After the first
   activation, use a backend version compatible with the registry for any rollback.

```sh
export BOOKING_REFERENCE_DATABASE_URL='<target PostgreSQL connection URL>'
bun scripts/booking-reference-rollout.ts audit
bun scripts/booking-reference-rollout.ts activate
# Stop new issuance when a rollback is required
bun scripts/booking-reference-rollout.ts pause
```

A prefix and month share 2,600,000 possible codes across all years, or 31,200,000 per prefix.
Each branch initial shares 676 prefix combinations. Neither pool resets. The backend checks
capacity hourly and logs `booking-reference-capacity-warning` around 80% occupancy. The audit
command exits with status 2 at the same threshold. Provision the existing Grafana/Loki route
before cutover so operations administrators receive warnings. Collision retries also emit
`booking-reference-collisions`. [Observability setup](OBSERVABILITY_DISCORD_LOKI.md)

## QA scenarios

- Compare proposals with actual locations. Test Tamale and Techiman competing for `TVT`,
  Sunyani using `SVT`, successive word initials, a single-word name and an approved fallback.
- Book multi-parcel and self-service requests. Double-submit, retry after a lost response and
  change the payload while reusing its ID. Verify one committed booking and its original codes.
- Exercise all 12 month values, Accra midnight/year boundaries, leading zeroes, forced code
  collisions and transaction rollback. Verify registry rows survive parcel deletion and a
  branch rename preserves historical origin. Explicitly migrate a prefix and test that no other
  location can acquire the retired value.
- With staging hardware, complete a booking on web, desktop and mobile. Print a sticker and
  payment document, scan and receive the parcel, check tracking, and compare search, transfer,
  report, SMS and WhatsApp values for both old and new bookings.
- Create an empty disposable local PostgreSQL database named `vipex_booking_refs` and migrate it
  with `MIGRATE_TARGET=test` and `TEST_DATABASE_URL=postgres:///vipex_booking_refs`. Set
  `BOOKING_REFERENCE_INTEGRATION=1` and run
  `bun test src/server/features/booking-references/generate.test.ts tests/server/booking-references.spec.ts`.
