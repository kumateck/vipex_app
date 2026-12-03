# Self-service database work

The normal public flow opens a static SPA, starts a session, fetches its branch metadata, optionally
looks up each completed phone field, lists destination branches and submits a draft. Destination
and review share the destination-branches RTK Query cache for the same arguments. The current
public flow leaves pickup location to staff. The legacy location endpoint remains available.
Draft submission returns the confirmation and any continuation in the same response.

| Step                              |                             Requests | SQL data statements on a successful path |
| --------------------------------- | -----------------------------------: | ---------------------------------------: |
| Start scan session                |                                    1 |                                        2 |
| Branch metadata                   |                                    1 |                                        2 |
| Sender and receiver phone lookups | Up to 2 for one completed phone each |                                   3 each |
| Destination branches              |                                    1 |                                        3 |
| Draft and confirmation            |                                    1 |       8 after this change, previously 10 |
| Replay accepted request           |                  1 only when retried |                                        1 |

The standard trace with two phone lookups has six API requests and 21 SQL data statements after
the change, versus 23 before. These are source-derived counts with the draft and queue rows measured
separately in PostgreSQL. Existing customer hints cost up to two additional reads during submit.
The final session in the scan skips the continuation insert. Rate-limit cache operations and
transaction-control commands are outside the SQL data statement counts.

The staff queue now filters by company, branch, status and expiry in its read query. The worker
deletes expired pending/claimed drafts and expired session/receipt entries in bounded batches.
Claims and completion enforce expiry regardless of the worker. Completed and cancelled drafts
are retained. Public submission uses one atomic `DELETE RETURNING` for token consumption within
the write transaction. It validates the returned branch, rolling back consumption on a mismatch.
Retry recovery handles a concurrent winner both at early validation and at transactional consume.
Staff completion and its booking ID idempotency remain unchanged. A bootstrap endpoint and
staff queue pagination await an endpoint trace on the staging UI and a compatibility plan.

The worker waits `SELF_SERVICE_CLEANUP_INTERVAL_SECONDS` after finishing a run. It defaults to 60
seconds and accepts 10–3,600. `SELF_SERVICE_CLEANUP_BATCH_SIZE` defaults to 250 and accepts 1–2,000.
It bounds each of pending drafts, claimed drafts and expired sessions/receipts independently.
A PostgreSQL advisory transaction lock allows at most one active sweep for the database.
