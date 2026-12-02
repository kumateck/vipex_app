# Database query analysis

The runtime has a single shared pool. Its existing effective defaults are 10 connections,
30 seconds to connect, 20 seconds idle and a 1,800-second lifetime. The following runtime variables
now allow per-environment overrides. Limits apply per process.

| Setting                                                                           | Default or range                                                                                             |
| --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `DB_POOL_MAX`                                                                     | 10, range 1–50                                                                                               |
| `DB_CONNECT_TIMEOUT_SECONDS`                                                      | 30, range 1–120                                                                                              |
| `DB_IDLE_TIMEOUT_SECONDS`                                                         | 20, range 1–3,600                                                                                            |
| `DB_MAX_LIFETIME_SECONDS`                                                         | 1,800, range 1–86,400                                                                                        |
| `DB_STATEMENT_TIMEOUT_MS`, `DB_LOCK_TIMEOUT_MS`, `DB_IDLE_TRANSACTION_TIMEOUT_MS` | Unset uses the PostgreSQL setting. Explicit range 0–3,600,000. Zero disables that timeout on the connection. |
| `DB_APPLICATION_NAME`                                                             | `vipex-api`, up to 63 ASCII letters, digits, dots, underscores or hyphens                                    |

JIT stays off and parallel workers per gather stay at zero for the API connection. Optional HTTP
admission caps bound requests competing for the pool. Direct library calls and development tools
can still queue in the driver. PostgreSQL snapshots expose connection and wait counts. Direct
Postgres.js acquisition latency and per-transaction histograms are pending instrumentation.

The cleanup uses existing draft `(status, expires_at)` and session `(expires_at)` indexes.
For parcels, classify the top statement IDs into filter, sort, exact count and data projection.
Compare SQL plans on a scrubbed staging copy for source/destination and code/phone lookups,
cashier, credit and audit queries. Page IDs can be selected first only if sort/filter columns
and relationship cardinality preserve results. Exact-count callers keep the existing contract.

No schema migration is needed for this pass. Any later large-table index needs a measured plan,
write/storage budget and a documented `CREATE INDEX CONCURRENTLY` rollout outside the transaction
used by the normal migration runner. Test with six, eight and ten connections at the same workload.
