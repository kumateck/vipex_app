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
filter. Production now has no statement timeout for the API as a whole; a pool-wide limit is a
separate change, because migrations and scripts share the same pool settings.

- [Production assessment](01-production-performance-assessment.md) and [root-cause register](02-root-cause-analysis.md)
- [Database](03-database-query-analysis.md), [self-service](04-self-service-optimization.md), [cache](05-caching-architecture.md) and [frontend](06-frontend-request-optimization.md)
- [Isolation](07-workload-isolation.md), [adaptive protection](08-adaptive-performance-mode.md) and [observability](09-monitoring-and-observability.md)
- [Load testing](10-load-testing-strategy.md) and [benchmark results](11-performance-benchmark-results.md)
- [Deployment](12-production-deployment-plan.md), [rollback](13-rollback-and-recovery-plan.md), [diagnostics](14-production-diagnostics-runbook.md) and [capacity](15-capacity-planning.md)
