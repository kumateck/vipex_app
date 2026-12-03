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
