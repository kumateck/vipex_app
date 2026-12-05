# Database query analysis

The API server has two connection pools; scripts, jobs and migrations have one. Limits apply per
process. Code in `src/db/config.ts`, settings in `src/db/pool-settings.ts` and
`src/db/connection-timeouts.ts`.

- **Main pool** (`vipex-api`): every API request except reports. A parcel-list request uses it
  for everything except its search statements.
- **Heavy-read pool** (`vipex-api-heavy`, 3 connections): `/v1/reports/*` requests and the
  statements of every parcel search. Heavy reads queue among themselves here instead of taking
  main-pool connections. See [implementation progress](16-implementation-progress.md#api-database-guardrails-2026-12-05).
- **Scripts** (any entry other than `src/index.tsx`, including `docker exec … bun scripts/…`):
  one pool sized by `DB_POOL_MAX`, with no statement or idle-in-transaction timeout by default.
  `scripts/migrate.ts` creates its own one-connection clients and reads none of these settings.

| Setting                                 | Applies to             | Default or range                                                                                     |
| --------------------------------------- | ---------------------- | ---------------------------------------------------------------------------------------------------- |
| `DB_POOL_MAX`                           | API main pool, scripts | 10, range 1–50                                                                                       |
| `DB_HEAVY_POOL_MAX`                     | API heavy-read pool    | 3, range 1–20                                                                                        |
| `DB_CONNECT_TIMEOUT_SECONDS`            | all                    | 30, range 1–120                                                                                      |
| `DB_IDLE_TIMEOUT_SECONDS`               | all                    | 20, range 1–3,600                                                                                    |
| `DB_MAX_LIFETIME_SECONDS`               | all                    | 1,800, range 1–86,400                                                                                |
| `DB_STATEMENT_TIMEOUT_MS`               | API main pool          | 30,000                                                                                               |
| `DB_HEAVY_STATEMENT_TIMEOUT_MS`         | API heavy-read pool    | `DB_STATEMENT_TIMEOUT_MS`, else 30,000                                                               |
| `DB_IDLE_TRANSACTION_TIMEOUT_MS`        | both API pools         | 60,000                                                                                               |
| `DB_SCRIPT_STATEMENT_TIMEOUT_MS`        | scripts                | unset: PostgreSQL setting                                                                            |
| `DB_SCRIPT_IDLE_TRANSACTION_TIMEOUT_MS` | scripts                | unset: PostgreSQL setting                                                                            |
| `DB_LOCK_TIMEOUT_MS`                    | all                    | unset: PostgreSQL setting                                                                            |
| `DB_APPLICATION_NAME`                   | all                    | `vipex-api` (heavy pool adds `-heavy`), up to 63 ASCII letters, digits, dots, underscores or hyphens |

Every `*_MS` value is an integer from 0 to 3,600,000; 0 disables that timeout on the connection.
Before 2026-12-05 the three API timeouts had no default and applied to scripts as well.
Parcel searches set their own 20 s limit inside their transaction, which overrides the pool value.

JIT stays off and parallel workers per gather stay at zero on every connection. Optional HTTP
admission caps bound requests competing for the pool. API requests also cancel their queries when
the HTTP client disconnects. Direct library calls and development tools can still queue in the
driver. PostgreSQL snapshots expose connection and wait counts. Direct Postgres.js acquisition
latency and per-transaction histograms are pending instrumentation.

The cleanup uses existing draft `(status, expires_at)` and session `(expires_at)` indexes.
For parcels, classify the top statement IDs into filter, sort, exact count and data projection.
Compare SQL plans on a scrubbed staging copy for source/destination and code/phone lookups,
cashier, credit and audit queries. Page IDs can be selected first only if sort/filter columns
and relationship cardinality preserve results. Exact-count callers keep the existing contract.

December 4 read-only activity snapshots matched concurrent queries to the parcel-list search
count and row-projection shapes. One row query was still active after 18.24 seconds. The sampled
count and row queries both showed `BuffileWrite` waits. The server lacks `pg_stat_statements`.
Compare exact counts and row projections separately on staged representative parcel searches,
including common names, partial phone numbers, and exact booking codes. Preserve result IDs,
ordering and counts across plans. See the [production assessment](01-production-performance-assessment.md#december-4-follow-up-cpu-capture).

No schema migration is needed for this pass. Any later large-table index needs a measured plan,
write/storage budget and a documented `CREATE INDEX CONCURRENTLY` rollout outside the transaction
used by the normal migration runner. Test with six, eight and ten connections at the same workload.

## Parcel search without customer joins (December 2026)

The search filter used to left-join the sender, receiver and second-receiver customers for every
list and count, and the count was exact for every search. Search now reads only the parcel row:
names compare the trimmed snapshot or, when blank, an ID subquery on `customers.fullname`; phones
compare an ID subquery on `telephone`/`telephone2`. A search count stops at
`max(1000, offset + limit)` matches and flags the bound. An equivalence test compares both
filters over 21 terms, including blank and whitespace snapshots, null names, `%` and `_`.

On the 50,000-parcel local dataset (15 samples each, same data, no concurrency), totals matched in
all six scenarios. Sender name search p95 fell from 30.55 ms to 20.73 ms; the other scenarios
were within noise (awaiting pickup 50.12 → 51.61 ms, cashier collection 98.51 → 92.72 ms, exact
codes 6–8 ms). The local data has 162 name matches, so the 1,000 cap is not exercised there;
its benefit is on broad production searches that previously counted every match with three
joins. Leading-wildcard `ILIKE` still scans the branch's parcels.

### Trigram index trial (scratch data, December 2026)

A scratch database copied the searched columns: 300,000 customers and 600,000 parcels over four
companies, a company-wide search (Super Search shape) with the 1,001-row count cap, PostgreSQL
18.1 and parallel workers off as in production. Timings are single runs of `EXPLAIN ANALYZE`.

| Search term           | Current, no new indexes | Current + customer indexes | Rewrite + all indexes | Rewrite, no new indexes |
| --------------------- | ----------------------: | -------------------------: | --------------------: | ----------------------: |
| Rare name fragment    |                  418 ms |                     180 ms |                0.9 ms |                  427 ms |
| Phone fragment `0241` |                  306 ms |                      64 ms |                 60 ms |                 2471 ms |
| Booking code          |                       — |                     182 ms |                5.2 ms |                       — |
| Two characters `24`   |                  297 ms |                     332 ms |                     — |                       — |

Findings:

- Customer trigram indexes (phase 1) speed up the current search with no code change: its name
  and phone subqueries stop scanning every customer. The company's parcels are still scanned.
- Parcel trigram indexes are ignored by the current search. Its `CASE` name test and
  `IN (subquery)` phone test cannot use an index, so PostgreSQL scans every parcel in scope.
- An equivalent rewrite lets PostgreSQL combine one index per condition (`BitmapOr`): names as
  `btrim(snapshot) ILIKE p OR (blank snapshot AND id = ANY(ARRAY(customer ids)))`, phones as
  `id = ANY(ARRAY(customer ids))`. With all indexes it reads only matching parcels.
- **Without the indexes the rewrite is up to 8× slower** on broad phone searches, because it
  checks each parcel against an unhashed array.

### Index-aware search mode (implemented)

`parcelSearchCondition(search, mode)` has two forms with identical matches: `scan` (the CASE
and `IN (subquery)` form above) and `indexed` (the BitmapOr form). The repository asks
`parcelSearchMode.resolve()` (`parcel-search-index-readiness.ts`) which to use. It returns
`indexed` only when all eleven indexes from the ops SQL are valid and ready in the current
schema. It checks `pg_index` on the first search, caches the answer and refreshes it in the
background every five minutes. A failed check, a missing or invalid index, or
`PARCEL_SEARCH_TRIGRAM=0` gives `scan`. The equivalence test runs both forms against the former
joined search; a deliberate break in the blank-snapshot rule fails it.

On the 50,000-parcel benchmark with a 10,000-customer pool (15 prepared-statement runs per
scenario, so PostgreSQL's cached generic plans are included), page order and totals matched:

| Scenario                          |  Scan p95 | Indexed p95 | Count SQL, scan → indexed |
| --------------------------------- | --------: | ----------: | ------------------------: |
| Branch name search                |   32.4 ms |     18.7 ms |           17.09 → 0.65 ms |
| Company name search (943 matches) |   73.1 ms |     32.1 ms |           57.00 → 1.62 ms |
| Company partial tracking code     |   68.1 ms |     18.7 ms |           54.40 → 0.78 ms |
| Lists without search              | unchanged |   unchanged |                 unchanged |

The planner chose the indexes only once customer IDs were realistically spread. With every
synthetic parcel sharing one sender and receiver, it estimated that the customer-ID branches
matched all parcels and scanned instead. If production's customer IDs are heavily concentrated,
staging may show the same scan; check with the verify file and set `PARCEL_SEARCH_TRIGRAM=0` if
searches get slower.

- Terms under three characters cannot use trigrams; GIN then scans the whole index, about 10%
  slower here.

Index sizes on that data (random-hash names, so name indexes are a worst case): customer
name 39 MB, phone 9.9 MB, phone 2 1.7 MB; parcel sender name 103 MB, receiver name 55 MB,
booking 15 MB, tracking 14 MB, others under 7 MB; parcel table 106 MB. Real names share
more trigrams and should be smaller. Each parcel write updates seven more GIN indexes; measure
write latency and WAL on staging. Rollout steps are in the
[deployment plan](12-production-deployment-plan.md#parcel-search-trigram-indexes-staged-rollout).

## Destination queue ordering trial

The local baseline used the actual parcel-list projection and exact count. The existing
destination/status index found 8,573 awaiting-pickup rows. PostgreSQL scanned those candidates
before returning the first 20 projected rows. A partial index on
`(company_id, destination_id, status, created_at, id) WHERE NOT is_deleted` let the ordered
projection stop after 20 and helped the cashier list stop evaluating the payment filter once
the page was full. The exact cashier count still evaluated the filter across the full scope.
Code scans were already selective on the existing booking, tracking and return indexes.

The trial index used 5.45 MiB for 50,000 synthetic parcels, about 114 bytes per eligible row on
that dataset. Each new or changed eligible row can add index maintenance work. Measure write
throughput, WAL, index size and disk headroom on larger staging data before considering adoption.
The trial is outside the Drizzle journal. [Measured results](11-performance-benchmark-results.md)
