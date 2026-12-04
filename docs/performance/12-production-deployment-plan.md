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

QA after phase 1 (staging, then production): on Super Search, Receiver Cashier and Waiting for
Pickup, search a partial phone (4+ digits), a partial customer name, a booking code and a
two-character term. Confirm the same results and totals as before and faster responses for the
first three. Two-character terms cannot use trigrams and may be slightly slower.

QA after phase 2 (wait five minutes, or restart the API): repeat those searches plus a
company-wide Super Search by partial name and partial tracking code. Confirm identical results
and totals, and that the verify file shows rising scans on the parcel trigram indexes. Then run
the rollback file on staging, wait five minutes, and confirm searches still return the same
results.
