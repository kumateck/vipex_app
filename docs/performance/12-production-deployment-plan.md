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
