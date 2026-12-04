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

## December 4 morning spike and recovery

At 09:49 on 4 December 2026, Webmin showed 98% CPU on the shared four-vCPU host. The one-,
five- and 15-minute load averages were 3.83, 4.03 and 4.14. Memory usage was 73% and disk capacity
used was 53%. The CPU history also showed repeated intervals near 100% on its displayed timeline.

The terminal capture started at 09:52:07 UTC (Accra time), about three minutes after the dashboard
timestamp. Load averages had fallen to 0.53, 2.11 and 3.33. The four live `vmstat` samples showed
92–97% idle CPU and zero measured I/O wait, steal or swap activity. Over three seconds, the
highest individual process CPU averages were 2.64%. These readings describe the recovery window.

In the Docker sample from that window, `vipex_app_prod` used 2.84% CPU and 203 MiB of memory,
`postgres_db` used 6.06% CPU, and `formula-calculation` led at 27.62% CPU. Docker percentages
use one logical core as the 100% reference and its block I/O totals are cumulative. The 09:49
dashboard reading has no matching process or container sample.

## December 4 synchronized CPU capture

The 10:11:05–10:12:05 UTC capture contains 60 live host samples, 30 process intervals and six
Docker samples. Host user plus system CPU averaged 47.6% and reached 100% at 10:11:13 and
10:11:40. The run queue reached 22 on four vCPUs at 10:12:02, when CPU steal reached 30%.
I/O wait averaged 0.4% and peaked at 6%. The samples showed no swap activity.

`postgres_db` led five of six Docker samples. It reached 295.19% Docker CPU, about three of
four vCPUs, in the sample started at 10:11:38. At 10:11:15, the preceding two-second process
interval showed 309% CPU across processes named `postgres`. `vipex_app_prod` ranged from
2.05% to 9.29% Docker CPU. A `python3` process contributed intermittently, reaching 79% of one
core, and its workload was unidentified in this capture.

The capture shows PostgreSQL as the main measured workload during the busy window. CPU steal
also reduced available CPU during a later burst. The shared PostgreSQL container serves multiple
databases. The capture does not identify the database, query or maintenance task responsible for
the PostgreSQL CPU. Record active work grouped by database during the next spike and collect
paired query statistics for the implicated database. See the [diagnostics runbook](14-production-diagnostics-runbook.md#compare-a-database-interval).

## December 4 follow-up CPU capture

The 10:14:58–10:15:58 UTC capture had 60 live host samples, 30 process intervals and six
Docker samples. Host user plus system CPU averaged 77.8%, up from 47.6% in the prior capture.
There were 21 consecutive samples at 0–1% idle from 10:15:17 through 10:15:37. CPU steal
averaged 1.8% during that stretch. Its 25% peak happened earlier at 10:15:02. The run queue
reached 16 over the full minute, I/O wait averaged 0.8%, and there was no swap activity.

`postgres_db` led all six Docker samples, ranging from 161.68% to 308.97% CPU on Docker's
single-core scale. `vipex_app_prod` ranged from 12.66% to 27.87%. The same ten `postgres`
PIDs led the PostgreSQL process averages in both captures. They accounted for a combined
233.17% of one CPU core's capacity in the follow-up, compared with 241.60% across all
sampled `postgres` processes. The sustained CPU pressure coincided with these processes.

The operator matched all ten surviving PIDs to `vipex_live_db` using the PostgreSQL process
titles in `postgres_db`. This identifies the VIPEX production database as the source of most
measured PostgreSQL process CPU in both captures.

At 10:21:26 UTC, a read-only production check found seven active VIPEX client backends with no
reported database wait, two waiting on I/O, and one with a client wait. `pg_stat_statements`
was neither installed in the database nor preloaded by the server, and the active query IDs were
null. Subsequent samples returned operation summaries and public table names only. Reads on
`parcels`, `customers` and `deliveries` recurred across the samples.

Between 10:23:40 and 10:23:54, five read-only samples classified the visible statement prefixes
against the parcel-list repository's count and row queries. At 10:23:40, six row queries and
four search counts were active without a reported wait. At 10:23:50, one row query had been
active for 18.24 seconds. Search counts exposed up to 13 case-insensitive match predicates in
their visible prefixes. Both query shapes also appeared with `BuffileWrite` waits. These are
elapsed activity measurements from a later window. They identify the parcel-list query paths
to investigate and leave individual request filters, execution plans and CPU time unmeasured.

## Application resource model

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
