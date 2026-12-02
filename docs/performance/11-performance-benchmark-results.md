# Performance benchmark results

These results come from a disposable PostgreSQL 18.1 instance via Unix socket. The staff queue
fixture has 100 active and 20 expired drafts. Each code path ran sequentially through its service
methods. `pg_stat_statements` counted SQL data statements. The following latencies are a single
small run and include process overhead.

| Path                                 | Samples per version | SQL statements per request before → after          | Local p95 before → after |
| ------------------------------------ | ------------------: | -------------------------------------------------- | ------------------------ |
| Staff draft queue                    |                  40 | 3 → 2. The previous 40 `DELETE` calls became zero. | 2.30 → 2.12 ms           |
| Fresh public draft with continuation |                  10 | 10 → 8. Two `SELECT` calls removed.                | 8.52 → 7.85 ms           |
| Successful replay                    |                  10 | 1 → 1                                              | 0.37 → 2.55 ms           |

Run `bun scripts/performance/benchmark-self-service.ts` with `NODE_ENV=test`, both database URLs
set to `postgres:///vipex_performance_local`, a fresh migration, and a disposable instance with
`pg_stat_statements` loaded. The tool resets instance-wide statement statistics, so use a
dedicated local cluster only. The replay timing difference shows why these samples do not
establish a latency improvement. There is no measured production CPU or concurrency result.

A separate five-second loopback smoke run started 25 simulated public clients and recorded
34 successful draft submissions and two successful replay checks across 206 HTTP responses.
All returned HTTP 200. The harness checks that each sampled replay returns its original draft ID.
This verifies the HTTP scenario and is too short and small for a capacity claim.
