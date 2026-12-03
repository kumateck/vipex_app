# Production diagnostics runbook

Run with an approved read-only database role. `pg_read_all_stats` visibility may be needed for
statement IDs belonging to other roles. Keep `VIPEX_DIAGNOSTICS_DATABASE_URL` in the approved
secret environment. The Bun collector uses one connection, read-only transactions and short
query/lock timeouts. It emits aggregate activity, relation stats, and up to 100 query IDs where the
extension is available. It omits credentials, raw SQL, binds and customer records.

```sh
bun scripts/performance/production-diagnostics.ts
bash ops/performance/host-diagnostics.sh vipex_app_prod
```

Capture quiet and peak snapshots with comparable intervals. Pair restart and stats reset times
before subtracting counters. Confirm cgroup CPU, memory pressure, steal, I/O wait, and the actual
container/image. Check Redis presence by printing only a boolean for `process.env.REDIS_URL`
inside the verified container. Compare the findings with app workload samples and access volume.
Label a low-traffic evening sample as the quiet window. Record one start and one end sample
for each window with UTC timestamps and a note about the workload. The first `vmstat` CPU line
is averaged since boot. Use the following interval lines for the snapshot comparison. At a spike,
collect all active containers in one Docker sample. When available, `pidstat` adds a three-second
per-process CPU average. Process titles and connection states alone cannot attribute CPU.

For the database, capture both ends of a five-minute window with the same read-only role and
database. Write JSON to files on the operator machine and run the comparator there.

```sh
bun scripts/performance/production-diagnostics.ts > peak-start.json
# Repeat five minutes later while the incident window is active.
bun scripts/performance/production-diagnostics.ts > peak-end.json
bun scripts/performance/compare-diagnostics.ts peak-start.json peak-end.json
```

Repeat over a comparable quiet window when possible. The comparator refuses a database restart,
reset or reversed timestamps, and ranks elapsed SQL execution from shared query IDs when statement
reset metadata is available. A statement present in only one top list has no comparable delta.
Execution time includes waits, so corroborate it with CPU and I/O samples before attributing load.

Map query IDs to known repository paths in staging. Use plain `EXPLAIN` for approved production
queries with typed synthetic parameters. Setting `VIPEX_DIAGNOSTICS_EXPLAIN=1` includes plain
plans for the staff draft queue and cleanup row selection with static synthetic IDs. Run
`EXPLAIN (ANALYZE, BUFFERS)` only on a scrubbed
staging copy unless production execution has been explicitly approved. Do not reset production
statistics, restart services, or enable extensions as part of read-only collection.
