# Load testing strategy

`ops/performance/load-local.ts` uses Bun and an isolated staging service exposed on loopback.
It supports 25, 50, 150, 250, 500, 750 and 1,000 concurrent simulated clients with ramp-up and
think time. With no fixture inputs it checks liveness. With approved synthetic branch IDs and
terms version it can issue a session, look up synthetic contacts, list destinations, submit and
replay a draft. A synthetic staff token adds staff draft-queue reads. It prints only operation
names, response status aggregates and latency buckets and does not follow redirects.

Use `PERFORMANCE_BASE_URL`, `PERFORMANCE_USERS` and `PERFORMANCE_SECONDS`. For booking workflows
also set `PERFORMANCE_SOURCE_BRANCH_ID`, `PERFORMANCE_DESTINATION_BRANCH_ID`,
`PERFORMANCE_TERMS_VERSION` and `PERFORMANCE_DISPOSABLE_DATA=confirmed`. Set
`PERFORMANCE_STAFF_TOKEN` through the fixture environment for the mixed mode.

Use identical anonymized volumes, limits and simulated think time across comparisons. Record
actual 429 and 503 rates. Use an isolated reverse proxy with representative IP distribution for
production-like rate limits. Add authenticated parcel, cashier and rider workflows, provider
stubs, WebSocket sessions and teardown fixtures before running the full mixed-workload acceptance
matrix. Exercise sustained, spike, soak, contention, restart, Redis failure and reconnect tests.
Do not run against production data.
