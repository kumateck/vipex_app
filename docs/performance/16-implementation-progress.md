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
as a kill switch) and has not been run on staging or production. Production execution plans, latency
by request filter, Redis, the deployed image, the peak workload
mix and capacity at 150 or 500 users remain unverified.

On December 5, a slow-statement log showed open Shelf Picker Update pages with an active search
re-running the full awaiting-pickup search on every pickup-queue notice (about 106 s of 142 s of
slow statement time; see the [deployment plan](12-production-deployment-plan.md)). Web and Electron
Shelf Picker Update now skip live refreshes while a search is submitted and refresh once when it is
cleared. The mobile Awaiting Pickup and handover note queues still refresh live during a search.

- [Production assessment](01-production-performance-assessment.md) and [root-cause register](02-root-cause-analysis.md)
- [Database](03-database-query-analysis.md), [self-service](04-self-service-optimization.md), [cache](05-caching-architecture.md) and [frontend](06-frontend-request-optimization.md)
- [Isolation](07-workload-isolation.md), [adaptive protection](08-adaptive-performance-mode.md) and [observability](09-monitoring-and-observability.md)
- [Load testing](10-load-testing-strategy.md) and [benchmark results](11-performance-benchmark-results.md)
- [Deployment](12-production-deployment-plan.md), [rollback](13-rollback-and-recovery-plan.md), [diagnostics](14-production-diagnostics-runbook.md) and [capacity](15-capacity-planning.md)
