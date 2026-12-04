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

## Parcel list and candidate index

PostgreSQL 18.1 ran the existing Drizzle parcel-list repository on 50,000 synthetic parcels
distributed across five destinations. Each scenario used a 20-row first page and 20 timed calls
per version. The baseline and candidate shared one dataset. Row IDs, order and exact totals
matched across all six scenarios. The timing includes both SQL statements and app overhead.

| Scenario                               |  Baseline p95 |  Candidate p95 |  Page SQL execution time from EXPLAIN, before → after |
| -------------------------------------- | ------------: | -------------: | ----------------------------------------------------: |
| Awaiting Pickup                        |      78.22 ms |       56.37 ms |                                       48.05 → 0.63 ms |
| Receiver cashier collection filter     |     104.84 ms |       20.64 ms |                                       97.34 → 0.67 ms |
| Sender name search                     |      41.22 ms |       42.31 ms |                                       12.74 → 2.25 ms |
| Exact booking, tracking or return code | 9.68–11.18 ms | 10.36–10.53 ms | Each below 0.34 ms at baseline and with the candidate |

The sender name search still paid for the broad count and showed no end-to-end improvement.
The cashier count SQL remained about 20 ms. These synthetic results support a staging trial
for the two ordered queues. They do not establish a production bottleneck or a capacity result.

To reproduce on an isolated temporary PostgreSQL Unix socket, migrate the disposable database
`vipex_parcel_perf_local`, then set `NODE_ENV=test` and both database URLs to
`postgres:///vipex_parcel_perf_local`. Run
`PERFORMANCE_TRY_PARCEL_LIST_INDEX=1 bun scripts/performance/benchmark-parcel-list.ts`.
`PERFORMANCE_PARCEL_ROWS` and `PERFORMANCE_PARCEL_SAMPLES` control fixture size and repetitions.
The script inserts synthetic rows, runs the two actual SQL plans with `EXPLAIN ANALYZE`, removes
the experimental index and removes the fixture rows. Use a disposable database because historical
booking reference reservations are intentionally retained by the database.

### Parcel search without customer joins (December 2026)

Same 50,000-parcel dataset and script, 15 samples, baseline `HEAD` versus the parcel-only search
with the 1,000 count cap. Totals matched in every scenario.

| Scenario           | Baseline p95 | Candidate p95 | Count SQL from EXPLAIN, before → after |
| ------------------ | -----------: | ------------: | -------------------------------------: |
| Awaiting Pickup    |     50.12 ms |      51.61 ms |                         1.99 → 2.26 ms |
| Cashier collection |     98.51 ms |      92.72 ms |                       42.79 → 42.25 ms |
| Sender name search |     30.55 ms |      20.73 ms |                         9.56 → 9.08 ms |
| Exact codes        | 6.40–7.65 ms |  6.04–6.65 ms |                           0.02 ms each |

Local name search improved by about a third. The count cap is not exercised by this dataset
(162 name matches); production searches matching thousands of parcels gain most from it.

### Search trigram indexes (December 2026)

`PERFORMANCE_TRY_SEARCH_INDEXES=1` builds the indexes from the `ops/performance` trigram SQL
files, checks that the indexed search was selected and returns the same pages and totals, then
drops them. The fixture now spreads parcels over `max(100, rows / 5)` customers, and two
company-wide (Super Search) scenarios were added, so earlier tables in this file are not
directly comparable. Results are in the
[database analysis](03-database-query-analysis.md#index-aware-search-mode-implemented).
