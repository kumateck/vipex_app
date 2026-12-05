# Performance implementation progress

The dedicated branch starts at `c77815a4`. The production snapshot in the brief is operator-reported.
The changes on this branch are evaluated locally before any production promotion.

| Stage | Decision and evidence required                                                                                                                                                                                                                                                       |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A     | Local baseline and a busy production host interval captured. Read-only database diagnostics, optional resource settings and bounded self-service cleanup implemented. Database-level production capture pending.                                                                     |
| B     | Fresh public submit reduced by two SQL reads. Parcel plans, indexes, caching and frontend changes require peak query and client traces.                                                                                                                                              |
| C     | Static admission controls, coarse performance samples and bounded shutdown implemented. Redis changes, adaptive modes, outbox and workload splits need staging evidence.                                                                                                             |
| D     | All five local Husky quality checks passed. The pre-push suite recorded 545 passes and zero failures. The separate focused suite and 25-client HTTP smoke run passed. Capacity acceptance and provider/worker failure testing need an approved production-equivalent staging target. |

The assessment records the December 2 quiet snapshots and busy-period Webmin screenshots.
The two December 4 synchronized captures identified PostgreSQL as the largest measured CPU
workload. All ten of the busiest PostgreSQL processes in both captures belonged to
`vipex_live_db`. The follow-up showed 21 consecutive near-saturated seconds with little CPU
steal. Read-only database samples then identified concurrent parcel search counts and row
projections. The server lacks `pg_stat_statements`. The 50,000-parcel local index trial reduced
ordered queue latency without changing returned rows, order or totals. The trial SQL is available
for isolated staging and is outside automatic migrations. Receiver Cashier signature watching no
longer re-reads the pending list on quiet four-second waits for clients that send `ifChanged=1`.
Older mobile builds keep the previous behavior until updated. Parcel search now filters on the parcel row
without three customer joins and stops counting at 1,000 matches ("1,000+" on screen). Live
tables keep rows visible during refreshes, and signature lists back off after failures instead of
showing "retrying" over loaded records. Staged trigram index SQL for parcel search is in
`ops/performance/` (phase 1 customers helps the current search; once phase 2 parcels is valid, the API
switches itself to an index-friendly search within five minutes, with `PARCEL_SEARCH_TRIGRAM=0`
as a kill switch). Phase 1 (customers) was run directly on production on 2026-12-05, without a
staging run, after CPU sampling showed the search's customer scans dominating; phase 2 has not
been run anywhere (see the production run in the [deployment plan](12-production-deployment-plan.md)). Production execution plans, latency
by request filter, Redis, the deployed image, the peak workload
mix and capacity at 150 or 500 users remain unverified.

## Two-step parcel list (2026-12-05)

Addresses the second fix named in the [load diagnosis](12-production-deployment-plan.md). Before this
change `listParcelsRepo` built a full display row (about 20 joined tables, payment and storage
subqueries, about 6 KB a row) for every parcel matching the filters, sorted all of them and kept one
page. It now runs two statements:

1. **Page keys** (`parcel-list/parcel-list-matches.ts`): `parcels` with only the joins the filters and
   sort read, using the same `where` and `order by` as before, then `limit`/`offset`. Consignment
   items and consignments join only for the send-date and consignment-number filters. Pickup queues
   join only for the queue filters (`hasPickupQueue`, shelf picker assignment, queue code), the shelf
   picker order and the queue-number sort. The count uses the same builder, so the page and the total
   always agree.
2. **Display rows** (`parcel-list/parcel-list-rows.ts`): the previous projection and joins for those
   keys alone, ordered by their position in the page (`array_position`).

Results, order, totals and the response shape are unchanged. Two details keep that exact:

- `deliveries` has no unique index per parcel, and `createDeliverySvc` does not check for an existing
  delivery. A parcel with two deliveries has therefore always shown one row per delivery, and the
  total has counted both. Step 1 keeps the `deliveries` join and returns (parcel, delivery) keys, so
  pages still break between those rows exactly as before. A unique index on `deliveries(parcel_id)`,
  after merging any duplicates, would let step 1 drop this join. That is a separate data change.
- Every other display join matches at most one row per parcel (primary keys, the active
  consignment-item unique index, the open-ticket-per-day unique index, or the single-row "latest
  ticket" subquery), so moving those joins to step 2 does not change which rows exist.

Known difference: the two statements no longer share one snapshot. If a delivery is removed between
them, that row drops from the page. If a parcel without a delivery gains one in that gap, the parcel
keeps its row. The count already ran as a separate statement.

**Measurements.** A local PostgreSQL 18.1 database with `shared_buffers` 128 MB (the same as
production) was seeded with `ops/performance/parcel-list-seed.sql`: 120,000 parcels, 110,000
consignment items, 35,000 deliveries, 15,000 pickup tickets, 80,000 customers, plus the phase 1
customer trigram indexes. Each statement was captured from the real code and run 7 times with
`EXPLAIN (ANALYZE, BUFFERS)`, warm cache. The table gives the median. "Generic" forces the prepared
generic plan that production uses after repeated executions; "custom" plans with the actual
values. The count statement is unchanged and not included.

| List (page of 20)                                                                           | Plan    | Before                        | After (step 1 + step 2)             |
| ------------------------------------------------------------------------------------------- | ------- | ----------------------------- | ----------------------------------- |
| Shelf Picker Update search, branch with 19,000 awaiting-pickup parcels, term matching 1,400 | generic | 143.6 ms, 37,446 buffers      | 72.6 + 2.3 ms, 4,897 + 666 buffers  |
|                                                                                             | custom  | 68.8 ms, 37,446 buffers       | 19.7 + 2.4 ms, 4,915 + 666 buffers  |
| Company-wide list, no filters, 120,000 parcels                                              | generic | 223.3 ms, 8,814 buffers       | 24.0 + 1.5 ms, 10,298 + 691 buffers |
|                                                                                             | custom  | 1,624.2 ms, 1,275,486 buffers | 24.8 + 1.5 ms, 10,298 + 691 buffers |
| Super Search, undelivered first, term matching 1,000+                                       | generic | 76.7 ms, 9,533 buffers        | 70.5 + 1.6 ms, 11,044 + 662 buffers |
|                                                                                             | custom  | 177.4 ms, 98,932 buffers      | 76.6 + 1.6 ms, 11,044 + 662 buffers |

In the Shelf Picker search, the old plan read all of `consignment_items` and `deliveries` for hash
joins and sorted 1,400 rows of about 6 KB. The new step 1 reads no `consignment_items`. Its remaining
time is the parcel search filter (about 33 ms; the phase 2 parcel trigram indexes target this) and
the open-ticket join, which both plans run as a nested loop over every open ticket of the day (420,000
rows removed by the join filter with 300 open tickets). That join is a separate follow-up. On the
company-wide list, step 1 still hash-joins `deliveries` (see above), but it sorts 34-byte keys instead
of full rows. These are synthetic-data numbers; production plans and latencies are not yet measured.

**Tests.** `tests/server/parcel-list-two-step.spec.ts` compares the new list with a reference copy
of the single query (`tests/utils/parcel-list-single-query.ts`) in 24 list modes, full and in pages
of three: default, both searches, call-center order (all and one assignee), Shelf Picker
(queued-only, search, assigned to me, any assignee), undelivered first (search and newest-first),
send date, consignment serial and code, rider returned, received/not received, sender paid, the three
payment types, the Receiver Cashier queue, queue-number then id, and tracking code descending. It also
covers an offset past the end and a parcel with two deliveries (one row per delivery, a page that ends
between them). On the seeded database, nine further list modes returned identical rows and totals
from both implementations.
On December 5, a slow-statement log showed open Shelf Picker Update pages with an active search
re-running the full awaiting-pickup search on every pickup-queue notice (about 106 s of 142 s of
slow statement time; see the [deployment plan](12-production-deployment-plan.md)). Web and Electron
Shelf Picker Update now skip live refreshes while a search is submitted and refresh once when it is
cleared. The mobile Awaiting Pickup and handover note queues still refresh live during a search.

## Runaway search incident and fix (2026-12-05)

**Incident.** From about 15:16 UTC the production web app stopped answering: the API's own samples
showed requests waiting rising from 9 to 850 in five minutes with none completing, while the API
used 2–3% CPU. Seven PostgreSQL backends had each run for 37–43 minutes at about 97% CPU. All were
the same company-wide search, the page step of the two-step list
(`select parcels.id, deliveries.id … where company_id = $1 and (… search …) order by … limit`),
started one minute apart. Together they held the API's connection pool, so every other request
queued. They were cancelled with `pg_cancel_backend` at about 15:22 (see the
[diagnostics runbook](14-production-diagnostics-runbook.md#free-a-pool-held-by-runaway-queries));
the API recovered within a minute and was restarted at 15:24.

**Cause.** The page step has few joins and a small `limit`, so for a search PostgreSQL may walk
parcels in sort order and test each one, expecting to find a page quickly. With a rare term it
walks every parcel in the company. The scan-mode search wrote its six customer name and phone
checks as `customer_id in (select … from customers …)`, which lets the planner re-run each
customer lookup for every parcel (cheap-looking once the phase 1 customer trigram indexes existed):
about 194,000 parcels × 6 lookups per request. The former single query joined every display table
first and was planned differently, so it never chose that plan.

**Fix.**

- `scannedParty` in `parcel-list/parcel-list-search.ts` uses `customer_id = any(array(select …))`,
  as the indexed mode already did. PostgreSQL runs each lookup once per query. Matches are
  unchanged (`tests/server/parcel-list-two-step.spec.ts`, `parcel-list-search-equivalence.spec.ts`).
- `parcel-list/parcel-list-search-timeout.ts`: a search's count, page and row statements run on one
  connection with `statement_timeout` 20 s (`set_config(..., true)`, so it ends with the
  transaction). A runaway search now fails after 20 s instead of holding a connection. A caller's
  own transaction is left unchanged. Searches run their statements one after another instead of in
  parallel. Tested in `tests/server/parcel-list-search-timeout.spec.ts`.

**Lesson.** A plan change that removes joins can change how PostgreSQL evaluates subqueries in the
filter. The API as a whole had no statement timeout at the time, because migrations and scripts
shared the same pool settings; the next section adds one for the API only.

- [Production assessment](01-production-performance-assessment.md) and [root-cause register](02-root-cause-analysis.md)
- [Database](03-database-query-analysis.md), [self-service](04-self-service-optimization.md), [cache](05-caching-architecture.md) and [frontend](06-frontend-request-optimization.md)
- [Isolation](07-workload-isolation.md), [adaptive protection](08-adaptive-performance-mode.md) and [observability](09-monitoring-and-observability.md)
- [Load testing](10-load-testing-strategy.md) and [benchmark results](11-performance-benchmark-results.md)
- [Deployment](12-production-deployment-plan.md), [rollback](13-rollback-and-recovery-plan.md), [diagnostics](14-production-diagnostics-runbook.md) and [capacity](15-capacity-planning.md)

## API database guardrails (2026-12-05)

After the runaway-search incident, nothing but the parcel search's own 20 s limit bounded how long
an API query could hold a connection: PostgreSQL kept running a query after the browser or nginx
gave up, and parcel searches and reports drew from the same 10-connection pool as everything else.
Four guardrails now apply to the API server process (`bun src/index.tsx`). Settings are listed in
[database query analysis](03-database-query-analysis.md).

1. **API-wide statement timeout.** API connections start with `statement_timeout` 30 s
   (`DB_STATEMENT_TIMEOUT_MS`). A statement past it fails with SQLSTATE 57014 and the request gets
   the standard `500 INTERNAL_SERVER_ERROR` response; there is no dedicated timeout response yet.
   Parcel searches keep their tighter 20 s limit (`parcel-list-search-timeout.ts`).
2. **Idle-in-transaction timeout.** API connections start with
   `idle_in_transaction_session_timeout` 60 s (`DB_IDLE_TRANSACTION_TIMEOUT_MS`). PostgreSQL ends a
   session that leaves a transaction open and idle that long, releasing its locks; the next
   statement on it fails and postgres.js opens a new connection.
3. **Cancel on disconnect.** Each API request runs in a database scope
   (`src/server/middlewares/database-request-scope.ts`, `src/db/request-scope.ts`) holding the
   request's abort signal. Bun aborts it when the client disconnects, when nginx closes the upstream
   connection on its proxy timeout, or when Bun's 60 s idle timeout closes the socket. The drizzle
   `db` client (`src/db/request-aware-client.ts`) then cancels that request's queries, including
   those inside transactions: a query still waiting for a pooled connection is dropped without
   reaching PostgreSQL, a running one gets a PostgreSQL cancel request sent on a separate socket
   (postgres.js `query.cancel()`, so it needs no pool connection), and a query started after the
   abort fails at once. This applies to every API route, not only the parcel list. Not covered:
   the raw postgres.js `sql` client, which is used directly in a few places, and drizzle queries
   built inside a request but awaited outside it.
4. **Heavy-read bulkhead.** The API has a second pool of 3 connections (`DB_HEAVY_POOL_MAX`,
   `application_name` `vipex-api-heavy`, statement timeout `DB_HEAVY_STATEMENT_TIMEOUT_MS`).
   `/v1/reports/*` requests and every parcel search's statements run on it, so at most 3 heavy reads
   run at once and the rest wait in the API process without holding main-pool connections.

**How callers choose the heavy pool.** Nobody passes a client. The request scope names the pool,
and `db` sends each query to the pool its scope names. Report requests are recognised by path in
the same place as the existing admission classification (`classifyWorkload`), so their
repositories, and any shared helpers they call, need no change. Code inside a non-report request
opts in with `runOnHeavyReadPool(() => …)`; `withParcelSearchTimeout` does this, so every
`listParcelsRepo` caller with a search (parcel list, discrepancy list, digital receipts, maintenance
inspections) is covered without edits. A caller that passes its own transaction keeps it on that
transaction's pool. The alternative, a separate `heavyDb` imported by about 20 reporting files and
the helpers they share, was rejected: more churn, and a forgotten import silently falls back to the
main pool.

**Scripts and migrations.** The API role is decided by the entry module, not the environment, so a
script started with `docker exec` inside the API container is still a script: one pool, no
statement or idle-in-transaction timeout unless `DB_SCRIPT_STATEMENT_TIMEOUT_MS` or
`DB_SCRIPT_IDLE_TRANSACTION_TIMEOUT_MS` is set, and no heavy-read pool. `scripts/migrate.ts` builds
its own one-connection clients and is unaffected.

**Capacity.** Each API process now opens up to `DB_POOL_MAX` + `DB_HEAVY_POOL_MAX` connections
(13 by default) instead of 10. Check this against PostgreSQL `max_connections` with any scripts
running alongside.

**Tests.**

- `tests/server/db-pool-guardrails.spec.ts`: defaults and overrides per pool, script isolation,
  entry-module detection, report routing, and that `scripts/migrate.ts` reads no pool settings.
- `tests/server/db-script-timeouts.spec.ts` (PostgreSQL): API connections report `30s` and `1min`,
  an API statement past its limit fails with 57014, a script importing `src/db/config.ts` keeps
  the server defaults with 1 ms API limits configured, and `scripts/migrate.ts` succeeds with them.
- `tests/server/db-request-cancellation.spec.ts` (PostgreSQL): abort cancels a running query, a
  query in a transaction and a query queued for a connection; an already-aborted request sends
  nothing; a real HTTP client disconnect through `Bun.serve` stops the query in
  `pg_stat_activity`; the heavy pool is separate, parses values like the main pool, and a saturated
  heavy pool does not delay main-pool queries.
- `tests/server/parcel-list-search-timeout.spec.ts`: parcel searches run on the heavy-read pool.

**Rollout.** No migration. Watch `vipex-api` and `vipex-api-heavy` in `pg_stat_activity` and the
API's 500 rate after deploy. To relax a limit without a code change, set the matching runtime
setting (the deploy action accepts `DB_HEAVY_POOL_MAX` and `DB_HEAVY_STATEMENT_TIMEOUT_MS` as well
as the existing ones); `0` disables a timeout.
