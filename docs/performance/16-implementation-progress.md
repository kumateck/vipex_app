# Performance implementation progress

The dedicated branch starts at `c77815a4`. The production snapshot in the brief is operator-reported.
The changes on this branch are evaluated locally before any production promotion.

| Stage | Decision and evidence required                                                                                                                                                                                                                                                       |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A     | Local baseline captured. Read-only database diagnostics, optional resource settings and bounded self-service cleanup implemented. Production collection pending.                                                                                                                     |
| B     | Fresh public submit reduced by two SQL reads. Parcel plans, indexes, caching and frontend changes require peak query and client traces.                                                                                                                                              |
| C     | Static admission controls, coarse performance samples and bounded shutdown implemented. Redis changes, adaptive modes, outbox and workload splits need staging evidence.                                                                                                             |
| D     | All five local Husky quality checks passed. The pre-push suite recorded 545 passes and zero failures. The separate focused suite and 25-client HTTP smoke run passed. Capacity acceptance and provider/worker failure testing need an approved production-equivalent staging target. |

The 18:52 quiet snapshot, 19:57 all-container and process capture, and the busy-period Webmin
screenshots have been recorded.
The database interval comparator is available for a paired capture. Process and container CPU
during a spike remain open. The 50,000-parcel local index trial reduced
ordered queue latency without changing returned rows, order or totals. The trial SQL is available
for isolated staging and is outside automatic migrations. Peak production attribution still
requires host and database measurements. Production Redis, the deployed image, the peak workload
mix and capacity at 150 or 500 users remain unverified.

- [Production assessment](01-production-performance-assessment.md) and [root-cause register](02-root-cause-analysis.md)
- [Database](03-database-query-analysis.md), [self-service](04-self-service-optimization.md), [cache](05-caching-architecture.md) and [frontend](06-frontend-request-optimization.md)
- [Isolation](07-workload-isolation.md), [adaptive protection](08-adaptive-performance-mode.md) and [observability](09-monitoring-and-observability.md)
- [Load testing](10-load-testing-strategy.md) and [benchmark results](11-performance-benchmark-results.md)
- [Deployment](12-production-deployment-plan.md), [rollback](13-rollback-and-recovery-plan.md), [diagnostics](14-production-diagnostics-runbook.md) and [capacity](15-capacity-planning.md)
