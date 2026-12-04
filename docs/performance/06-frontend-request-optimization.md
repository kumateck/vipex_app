# Frontend request optimization

Public contact lookup already debounces edited phone fields. Destination and review share their
branch-options RTK Query key, which avoids one duplicate fetch when the cache remains subscribed.
The global RTK base disables refetch-on-focus. The pickup board has a five-second poll. Payments,
signatures and approval flows use workflow-specific intervals. Source review does not establish
what fraction of production traffic they generate.

The current pass reduces backend work without changing UI, endpoint shapes or polling. For the
next trial, capture endpoint counts with focused and hidden web/desktop tabs, mobile foreground
and background, and interrupted sender and receiver workflows. Prioritize visibility-aware pickup
board refresh and focused tag invalidation. For payments and signature pending states, validate
time to confirmation and reconnect recovery before changing polling. A transient 503 carries
`Retry-After: 2` when an opt-in application cap rejects an excess request. A submit retry must
reuse the existing request ID or self-service token.

Receiver Cashier signature watching uses short checks on updated web, Desktop and mobile. At
14:44 UTC on December 4, Apache prefork reached `MaxRequestWorkers` while access logs showed
207 successful `/v1/payments/receiver-handovers` requests in one minute from one logged source.
The previous protocol could hold a worker for four seconds per quiet request. The logs establish
worker saturation and request volume. They cannot identify every request holding a worker or
attribute a logged source to an individual workstation or bot.

Updated clients send `wait=0` and wait locally for the next check. The branch list checks about
every 7.5 seconds while visible and the open dialog checks the exact parcel about every four
seconds. `ifChanged=1` still skips a database read for an unchanged revision between rechecks.
The branch list rechecks after 15 seconds and an exact parcel after four seconds to recover
changes saved on another process. Each check is authenticated. Older clients keep the legacy
server wait. Deploy the API first, reload old web/Desktop sessions, then release mobile. Verify
the request cadence, completion time and Apache worker saturation during comparable peak windows.

Push update (December 4, later): handover writes publish `receiver-handover.changed` through
PostgreSQL `NOTIFY` and the existing branch WebSocket (`channel=pickup-queues`). Connected web,
Desktop and mobile screens re-read only when something changed, plus one safety check every 60
seconds, instead of every four to 7.5 seconds. Polling at the old rate resumes only while the
socket is disconnected. With nginx in front, the open sockets no longer hold Apache workers.
Measure: `/v1/payments/receiver-handovers` requests per minute in
`/var/log/nginx/vipex_prod_access.log` during the 06:00–07:00 UTC peak, before and after the
release.

Signature watchers on web, Electron and mobile now back off after failures (3, 6, 12, 24, then
30 seconds) instead of retrying every 3 seconds, so slow responses do not multiply requests.
Live pickup queue reloads are at least two seconds apart. Shared tables keep their rows during
background refreshes. Together these remove the constant skeleton and **Retrying…** flashes that
staff reported on Shelf Picker Update and Receiver Cashier. Its production
traffic share and CPU effect remain unmeasured.
