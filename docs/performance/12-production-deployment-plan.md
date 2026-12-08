# Production deployment plan

Capture the current resource configuration and image digest. Run the baseline on a disposable
copy. The Docker action accepts the environment-specific `VIPEX_RUNTIME_SETTINGS` JSON object
for testing and production. Absent variables preserve existing default behavior. Supported
container keys include `APP_CPU_LIMIT`, `APP_CPU_SHARES`, `APP_MEMORY_LIMIT`,
`APP_MEMORY_RESERVATION` and `APP_PIDS_LIMIT`. It also passes the documented pool, cleanup,
admission and summary settings. The app runtime validates ranges at startup.

Use a staging sweep of six, eight and ten connections with independent CPU and request budgets.
Use cgroup throttling, host load, RSS, queue sizes, accepted work and tail latency together.
Docker now checks `/health` for process liveness and allows up to 30 seconds for an orderly stop.
Check DB-dependent readiness separately using a known safe operational request. Application
deployment preserves previously pulled images and avoids pruning images used by other projects.

No schema migration is required for this pass. Promote only an independently verified image after
approval, during an agreed window. The promotion workflow recreates its container and does not
perform a zero-downtime cutover. Verify health and smoke test booking, receiving, cashier and
pickup immediately after promotion.

## Staging-only parcel index trial

On approved isolated staging, use `psql -X -f ops/performance/parcel-destination-order-candidate.sql`
outside a transaction. Check `pg_index.indisvalid` and `indisready` for
`parcels_company_destination_status_created_id_idx`. A cancelled build can leave an invalid index.
If that happens, remove it with `DROP INDEX CONCURRENTLY` outside a transaction before retrying.
Record disk use, table write latency and WAL alongside queue p95. Remove the test index with the
same concurrent drop command between comparisons. Production adoption requires separate approval.

## Parcel search trigram indexes (staged rollout)

Four files in `ops/performance/` build trigram (`pg_trgm`) indexes for parcel search. None runs
through the migration runner, because `CREATE INDEX CONCURRENTLY` cannot run inside its
transaction. Run each with `psql -X -v ON_ERROR_STOP=1 "$DATABASE_URL" -f <file>` outside a
transaction, on staging first, at a quiet hour. The role needs to own the tables, and
`CREATE EXTENSION pg_trgm` needs the database owner or a superuser. Builds do not block reads
or writes but wait for older transactions, so a long-open session delays them.

1. **Phase 1, customers** (`parcel-search-trigram-phase1-customers.sql`): creates `pg_trgm` and
   GIN trigram indexes on `customers.fullname`, `telephone` and `telephone2`. The current search
   uses them at once for its name and phone subqueries; no app deploy is needed.
2. **Verify** (`parcel-search-trigram-verify.sql`, read-only): every built index must show
   `valid = t` and `ready = t`. After some searches, `scans_since_stats_reset` rises for the
   customer indexes.
3. **Phase 2, parcels** (`parcel-search-trigram-phase2-parcels.sql`): refuses to run unless phase
   1 is valid. Adds GIN trigram indexes on booking, tracking, return tag, staff name and the
   trimmed sender, receiver and second-receiver name snapshots, plus a btree on
   `second_receiver_id`. Each API process checks the catalog on its first search and then
   every five minutes; once all eleven indexes are valid it switches to the index-friendly
   search with no deploy. Rerun the verify file: parcel index scan counts rise after searches.
4. **Rollback** (`parcel-search-trigram-rollback.sql`): drops all eleven indexes concurrently,
   including any left invalid. Processes return to the scan search within five minutes; until
   then searches are slower (up to several times on broad phone searches), never wrong. To avoid
   that window, first deploy with `PARCEL_SEARCH_TRIGRAM=0`.

The runtime setting `PARCEL_SEARCH_TRIGRAM` (`0` or `1`, default on) is accepted in
`VIPEX_RUNTIME_SETTINGS`. `0` keeps the scan search even when the indexes exist; it is the kill
switch if staging shows a slower plan. Changing it needs a container restart.

Both build files stop with an error (exit status 3) if a same-named index is invalid from a
cancelled build; run the rollback file, then retry. They are safe to rerun when all indexes are
valid. Record disk use, parcel insert/update latency and WAL before and after phase 2, since
every parcel write updates seven more indexes. Production adoption requires separate approval.

**Production run, phase 1 (2026-12-05, approved by the owner, no staging run first).** Before:
Postgres used about three of eight cores; the parcel list and its search count were the only
queries active in ten one-second samples; none of the eleven indexes existed. Since the restart
20 hours earlier, `customers` (about 166,000 rows, 70 MB) had been read in full 332,576 times,
about 4.6 times a second. Phase 1 built the three customer indexes in seconds (8.4 MB, 5.3 MB,
0.6 MB) at 09:37 UTC, all valid. In the next three minutes full `customers` scans fell to about
0.7 a second (126) and the indexes served about 1,100 lookups. CPU stayed high, so the remaining
load is elsewhere. Phase 2 not run. Undo: the rollback file.

**Diagnosis of the remaining load (2026-12-05, 10:02–10:05 UTC, statements over 50 ms logged
without parameter values).** 374 slow statements took 142 s in three minutes. 152 were the Shelf
Picker Update list with a search term (`GET /v1/shipments/parcels/shelf-picker`, average 587 ms,
up to 1.2 s) and 153 its search count (average 109 ms): about 106 s of the 142 s. Four or five
identical statements started within milliseconds of each other every five to seven seconds: each
open Shelf Picker Update page refetches on every pickup-queue socket event (at most every two
seconds per page, `createPickupQueueRefreshScheduler`), including while a search is active, when
the list leaves its queued-only mode and searches every awaiting-pickup parcel in the branch. The
generic plan of that statement reads all of `consignment_items` (about 110,000 rows) and
`deliveries` for hash joins, because it builds full rows for every matching parcel (estimated
1,273) and only then sorts and keeps one page. A one-minute table sample at the same time showed
`bookings`, `consignment_items` and `deliveries` read in full about 37 times a minute and
`customers` 72 times. The call-center list (310 ms, index and primary-key joins only) is not a
cause. Fixes: do not live-refresh a searched Shelf Picker list (PR #406), and select the page of
parcel ids before joining the display tables in `listParcelsRepo` (PR #407). Both deployed on
2026-12-05; results below.

**Follow-up: page-first parcel list (deployed 2026-12-05).** The second fix
above is implemented: `listParcelsRepo` now picks the page with only the joins the filters and sort
read, then builds display rows for that page alone. Results, order and totals are unchanged. On
seeded local data at production volume, the Shelf Picker search's generic plan fell from 144 ms to
75 ms and no longer reads `consignment_items`. Details, measurements and the remaining costs are in
[implementation progress](16-implementation-progress.md#two-step-parcel-list-2026-12-05).

**Production after both fixes (2026-12-05, one-minute table samples at 11:42 and 11:55 UTC).**

| Measure                                      | 10:00 UTC, before      | 11:42 UTC, after       | 11:55 UTC, after       |
| -------------------------------------------- | ---------------------- | ---------------------- | ---------------------- |
| `customers` full scans a minute (rows read)  | 72 (12.0 million)      | 4 (0.67 million)       | 4 (0.67 million)       |
| `bookings` full scans a minute               | 37 (7.2 million rows)  | none in the top tables | none in the top tables |
| `consignment_items` full scans a minute      | 36 (6.9 million rows)  | none in the top tables | none in the top tables |
| `deliveries` full scans a minute             | 39 (0.34 million rows) | 27 (0.24 million rows) | 57 (0.50 million rows) |
| `parcels` full scans a minute (rows read)    | 2 (0.39 million)       | 0                      | 6 (1.16 million)       |
| `parcels` rows read through indexes a minute | 1.49 million           | 0.37 million           | 0.63 million           |
| Host CPU idle (`top`, 5 s)                   | 45–52%                 | 91%                    | 80%                    |
| Busiest app Postgres connection              | 33–71% CPU             | 9% CPU                 | 37% CPU                |

`deliveries` is still read in full by the list's page and count step, which joins it on purpose
(a parcel can have more than one delivery row, which changes the count; see
`parcel-list-matches.ts`). The table is small (about 8,800 rows), so this is left as is. Staff traffic was not compared between the two
samples, so the drop is indicative rather than a controlled benchmark. The 11:55 sample was busier: six
full `parcels` scans (about 194,000 rows each) are parcel-column searches (booking, tracking,
return tag, staff and name snapshots), which phase 2 of the trigram indexes would serve.

QA after phase 1 (staging, then production): on Super Search, Receiver Cashier and Waiting for
Pickup, search a partial phone (4+ digits), a partial customer name, a booking code and a
two-character term. Confirm the same results and totals as before and faster responses for the
first three. Two-character terms cannot use trigrams and may be slightly slower.

QA after phase 2 (wait five minutes, or restart the API): repeat those searches plus a
company-wide Super Search by partial name and partial tracking code. Confirm identical results
and totals, and that the verify file shows rising scans on the parcel trigram indexes. Then run
the rollback file on staging, wait five minutes, and confirm searches still return the same
results.
