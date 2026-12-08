# Production diagnostics runbook

For an active CPU spike, paste the [host capture block](#capture-an-active-cpu-spike) directly into
the production SSH terminal. It works from the home directory and uses the host's existing tools.
Bun lives in the VIPEX app image. The repository scripts' relative paths resolve from a VIPEX
checkout. The short host snapshot script is for a checkout on the Linux host being measured.

```sh
# Optional, from a VIPEX checkout on the Linux host with access to Docker.
bash ops/performance/host-diagnostics.sh vipex_app_prod
```

Capture quiet and peak snapshots with comparable intervals. Pair restart and stats reset times
before subtracting counters. Confirm cgroup CPU, memory pressure, steal, I/O wait, and the actual
container/image. Check Redis presence by printing only a boolean for `process.env.REDIS_URL`
inside the verified container. Compare the findings with app workload samples and access volume.
Label a low-traffic evening sample as the quiet window. Record one start and one end sample
for each window with UTC timestamps and a note about the workload. The first `vmstat` CPU line
is averaged since boot. Use the following interval lines for the snapshot comparison. Process
titles and connection states alone cannot attribute CPU.

## Capture an active CPU spike

Start this block in the production SSH terminal while the dashboard is still high. It collects
host, process and container measurements in the same window using the tools confirmed on this
host. It takes about a minute and stores permission-restricted logs for review. The commands
read metrics and use process names without arguments. If a command fails, check its log for
permission or tool errors and retain the other samples.

```sh
capture_dir=$(mktemp -d) && (
  export TZ=UTC LC_ALL=C
  date -u > "$capture_dir/window.txt"
  vmstat -t 1 61 > "$capture_dir/host.txt" 2>&1 &
  pidstat -u 2 30 > "$capture_dir/processes.txt" 2>&1 &
  for sample in 1 2 3 4 5 6; do
    date -u
    timeout -k 2s 7s docker stats --no-stream \
      --format 'table {{.Name}}\t{{.CPUPerc}}\t{{.MemUsage}}\t{{.BlockIO}}' ||
      printf 'Docker sample %s failed or timed out\n' "$sample"
    if [ "$sample" -lt 6 ]; then sleep 8; fi
  done > "$capture_dir/containers.txt" 2>&1 &
  wait
  date -u >> "$capture_dir/window.txt"
  printf 'Capture saved in %s\n' "$capture_dir"
)
```

Compare interval idle, I/O wait and steal with the processes and containers active during
that window. Docker uses one CPU core as its 100% reference. If the spike has already ended,
label the output as recovery. Check previously configured host metrics for the incident window
if they exist. If PostgreSQL leads during the spike, split the workload by database and use
paired database samples to identify statements that accumulated the most execution time.

## Compare a database interval

During a PostgreSQL spike on a shared host, capture which databases and backend types are active.
Run this in an approved PostgreSQL session with visibility into active backends. It records
counts and wait types without raw SQL, user names or client addresses. Repeat during the host
capture. Active backends without a reported wait are candidates for CPU attribution.

```sql
BEGIN READ ONLY;
SET LOCAL statement_timeout = '3s';
SELECT statement_timestamp() AS captured_at, datname, backend_type,
       COALESCE(wait_event_type, 'none reported') AS wait_type, count(*) AS backends
FROM pg_stat_activity
WHERE pid <> pg_backend_pid()
  AND (state = 'active' OR backend_type IN ('autovacuum worker', 'parallel worker'))
GROUP BY datname, backend_type, wait_event_type
ORDER BY backends DESC, datname, backend_type;
COMMIT;
```

Run from a VIPEX checkout with Bun and connectivity to the database. Use an approved read-only
database role and keep `VIPEX_DIAGNOSTICS_DATABASE_URL` in the approved secret environment.
`pg_read_all_stats` visibility may be needed for statement IDs belonging to other roles. The
collector uses one connection, read-only transactions and short query/lock timeouts. It emits
aggregate activity, relation stats and up to 100 query IDs where the extension is available. It
omits credentials, raw SQL, binds and customer records.

For the database, capture both ends of a five-minute window with the same read-only role and
database. Write JSON to files on the operator machine and run the comparator there.

```sh
bun scripts/performance/production-diagnostics.ts > peak-start.json
# Repeat five minutes later while the incident window is active.
bun scripts/performance/production-diagnostics.ts > peak-end.json
bun scripts/performance/compare-diagnostics.ts peak-start.json peak-end.json
```

If the running Docker image contains the collector and already has the approved diagnostic
connection configured, the equivalent collection command from SSH is below. It saves the snapshot
on the SSH host. The promotion workflow configures the app's database connection. The collector
requires its own approved read-only connection.

```sh
docker exec -w /app vipex_app_prod bun scripts/performance/production-diagnostics.ts > peak-start.json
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

## Free a pool held by runaway queries

Since the [API database guardrails](16-implementation-progress.md#api-database-guardrails-2026-12-05),
the API cancels its own statements after 30 s (parcel searches after 20 s) and when the client
disconnects, and parcel searches and reports run on a separate 3-connection pool
(`application_name` `vipex-api-heavy`). A pool should therefore no longer stay held for minutes by
API queries. Expect instead:

- slow or failing reports and parcel searches while other pages stay fast: the heavy-read pool is
  saturated. Check `SELECT application_name, state, count(*) FROM pg_stat_activity WHERE datname =
'vipex_live_db' GROUP BY 1, 2;` and look for `vipex-api-heavy` rows near the 20–30 s limit;
- `canceling statement due to statement timeout` (SQLSTATE 57014) in PostgreSQL and API logs, with
  a `500` to the client.

Statements older than two minutes now point to a script, a migration, a manual session, or a timeout
set to `0`. The procedure below still frees the pool in that case.

Symptom: the API's `app-performance-sample` log shows `active` climbing with `completed` at 0 while
the API's `cpuCorePercent` stays low, and `top` shows several `postgres` processes near 100% CPU.
This saves the text of every statement in the app database running longer than two minutes,
cancels them, and force-closes any that did not stop. Requests resume within seconds.

```sh
timeout 40 docker exec -i postgres_db psql -U root -d vipex_live_db -X -P pager=off <<'SQL' | tee ~/perf/stuck-$(date +%H%M).txt
SET statement_timeout = '15s';
SELECT pid, now()-query_start AS running_for, client_addr, left(regexp_replace(query,'\s+',' ','g'),200) AS starts, right(regexp_replace(query,'\s+',' ','g'),500) AS ends
FROM pg_stat_activity WHERE datname = 'vipex_live_db' AND state = 'active' AND pid <> pg_backend_pid() AND now()-query_start > interval '2 minutes' ORDER BY query_start;
SELECT pid, pg_cancel_backend(pid) AS cancelled FROM pg_stat_activity WHERE datname = 'vipex_live_db' AND state = 'active' AND pid <> pg_backend_pid() AND now()-query_start > interval '2 minutes';
SELECT pg_sleep(5);
SELECT pid, pg_terminate_backend(pid) AS force_closed FROM pg_stat_activity WHERE datname = 'vipex_live_db' AND state = 'active' AND pid <> pg_backend_pid() AND now()-query_start > interval '2 minutes';
SQL
```

`pg_stat_activity` keeps only the first 1,024 bytes of each statement (`track_activity_query_size`),
so long list queries are cut off; the start is enough to find the code path. Table statistics
(`pg_stat_user_tables`) count a statement's reads only when it finishes, so runaway statements
do not appear there. Used on 2026-12-05 (see the
[implementation progress](16-implementation-progress.md#runaway-search-incident-and-fix-2026-12-05)).
