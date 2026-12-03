# Workload isolation

The combined server now supports independent in-flight caps for public self-service, `/v1/reports`,
and other `/v1/` requests. An excess request is rejected before its handler with HTTP 503 and
`Retry-After: 2`. There is no application wait queue. Public POST `/drafts` is classified
separately from the staff GET queue and per-draft completion. Existing authorization still runs
on admitted requests. Static assets, liveness and WebSockets are outside these HTTP counters.

Caps are opt-in and per process. `APP_PUBLIC_SELF_SERVICE_MAX_IN_FLIGHT`,
`APP_REPORT_MAX_IN_FLIGHT` and `APP_OTHER_MAX_IN_FLIGHT` accept 0–1,000, with 0 leaving the
workload uncapped. Slots count API work through response creation. Test each configuration with real traffic ratios.
Logical admission is available first. Separate `public-api`, `internal-api` and `worker` profiles
remain candidates after staging establishes that the combined configuration cannot meet the
staff service objective. Any split needs an aggregate connection budget and a loss-tolerant,
authorized event model. Cross-instance delivery or durable outbox would follow committed records
and never replace authoritative refresh from the API.
