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

## Destination queue ordering trial

The local baseline used the actual parcel-list projection and exact count. The existing
destination/status index found 8,573 awaiting-pickup rows. PostgreSQL scanned those candidates
before returning the first 20 projected rows. A partial index on
`(company_id, destination_id, status, created_at, id) WHERE NOT is_deleted` let the ordered
projection stop after 20 and helped the cashier list stop evaluating the payment filter once
the page was full. The exact cashier count still evaluated the filter across the full scope.
Code scans were already selective on the existing booking, tracking and return indexes.

The trial index used 5.45 MiB for 50,000 synthetic parcels, about 114 bytes per eligible row on
that dataset. Each new or changed eligible row can add index maintenance work. Measure write
throughput, WAL, index size and disk headroom on larger staging data before considering adoption.
The trial is outside the Drizzle journal. [Measured results](11-performance-benchmark-results.md)
