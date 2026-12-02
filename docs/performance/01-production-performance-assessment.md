# Production performance assessment

Operations reports a shared four-vCPU, 8 GB DigitalOcean host, about 150 concurrent users,
90–100% peak CPU and a 15-minute load average of 6.29. These figures describe the incident
reported in the brief. The deployed image, container limits, active application mix, CPU steal,
and database time share require a matched production capture. The promotion workflow names
`vipex_app_prod`. Confirm the actual running container before collecting metrics.

## Quiet evening snapshot

The operator reported low traffic when collecting the snapshot on 2 December 2026 at
18:52:50 UTC (18:52:50 in Accra). Load averages were 1.32, 1.72 and 1.85 over one, five and
15 minutes. The two live `vmstat` samples reported 95% idle CPU and zero measured I/O wait,
steal or swap activity. The first row was a since-boot average. The `vipex_app_prod` container
reported 2.28% CPU and 218.4 MiB of memory against Docker's displayed 7.759 GiB limit. It was
running with no recorded restarts or out-of-memory kill. The Docker I/O totals are cumulative.
This capture establishes a quiet reference point.

## Shared-host follow-up at 19:57

On the same evening at 19:57:42, load averages were 0.69, 1.14 and 1.24. The four live `vmstat`
samples averaged 82.5% idle CPU, with 0–1% I/O wait and no measured steal or swap activity.
The all-container snapshot showed `postgres_db` highest at 39.38% on Docker's CPU measure,
followed by `oryx-erp-api-demo` at 9.88% and `vipex_app_prod` at 3.15%. VIPEX used 239.9 MiB
of memory in this sample. In the subsequent three-second process sample, the highest individual
averages were 10.56% for a .NET process and 5.28% each for two PostgreSQL processes. These are
separate measurement intervals.

The 19:57 capture adds an off-peak baseline for the shared database container. Docker reports
the container's aggregate work. The capture contains no measurements of how much work each
database contributed. The 148 GB read and 51 GB write totals for `postgres_db` are cumulative.
Peak attribution still needs aligned host and container samples with a PostgreSQL interval capture.

## Busy-period screenshot

The operator captured Webmin around 17:14 on 2 December 2026 (Accra time). The dashboard displayed
17:11, so use it as a busy-period screenshot rather than a synchronized sample. It showed 90% host
CPU, 65% memory usage, 48% disk capacity used, and load averages of 4.86, 3.48 and 6.29. The
history showed repeated spikes near the top of the CPU chart. The operator also reports seeing
99–102% during peak periods. The source and scale of that reading were not captured.

The 15-minute load average was 6.29 during the busy period and 1.85 in the evening capture.
The companion process list showed Bun, PostgreSQL and other services. Most visible VIPEX database
connections were idle, and one was in `BIND`. The list did not show per-process CPU percentages.
The screenshots establish host pressure and do not attribute it to a process, container or SQL
statement. Collect interval CPU, container CPU and database statistics during the same spike.

The application serves the SPA and Elysia from one Bun process. The API, periodic jobs and
Postgres.js pool share that process's resource budget. PostgreSQL executes on the database host
and needs a separate budget. Redis, when configured, supplies general cache and rate limits.
PostgreSQL remains authoritative for self-service sessions, recovery receipts and bookings.

```mermaid
flowchart LR
    Public[Public booking] --> App[Bun and Elysia]
    Staff[Staff clients] --> App
    App --> Pool[Shared Postgres.js pool]
    App --> Redis[Optional Redis cache]
    Worker[Bounded cleanup timer] --> Pool
    Pool --> PG[PostgreSQL]
```

Existing performance protections include parcel indexes (`0083`, `0088`), paginated operational
lists, immutable booking references, destination-option cache reuse in RTK Query, and a combined
pool with JIT and parallel gather disabled. Source history attributes those planner settings to
a production JIT delay and a shared-memory failure. Validate them against future production
captures before experimenting with changes.
