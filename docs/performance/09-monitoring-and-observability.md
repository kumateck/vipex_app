# Monitoring and observability

The runtime emits `app-performance-sample` every 60 seconds in production, configurable by
`APP_PERFORMANCE_SAMPLE_SECONDS`. Zero disables the scheduled summary. It records RSS, process CPU
as a percentage of one core, event-loop delay p95, and counts/approximate latency percentiles for
three fixed API workloads. Bucket bounds are upper estimates, with values above 60 seconds in
the final bucket. It excludes URL parameters, customers, credentials and query text. Cleanup
logs deletion counts and duration when it removes records, and a sanitized code on failure.

Use the existing Loki/Discord provisioning and correlate the summaries with host and database
snapshots. Example LogQL for the application stream is
`{job="vipex-api",environment="production"} |= "app-performance-sample" | json`.
Track rejection rate, cgroup CPU throttling, sustained p95 and database lock waits before choosing
alert thresholds. PostgreSQL diagnostic counters are cumulative and require deltas across
samples. Per-query spans, WebSocket counts, a dashboard and production alert provisioning
remain pending. [Existing observability](../OBSERVABILITY_DISCORD_LOKI.md)
