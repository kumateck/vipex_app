# Rollback and recovery

Before approval, record the previous image digest and environment's `VIPEX_RUNTIME_SETTINGS`
value. To reverse a limit or timeout change, restore the previous environment settings and
recreate using the approved promotion workflow. To reverse the implementation, promote the
recorded previous image and its settings. The changes in this pass require no schema downgrade. The optional parcel search trigram
indexes are removed with `ops/performance/parcel-search-trigram-rollback.sql` (concurrent drops,
no app downtime). API processes return to the scan search within five minutes; meanwhile
searches are slower but correct. Deploy with `PARCEL_SEARCH_TRIGRAM=0` first to avoid that window.

During an incident, preserve booking request IDs, public submission tokens and logs for
reconciliation. Retry the original operation against committed state. Verify the staff queue,
booking and payment flows after recovery and compare sustained 429/503/error rates with the
baseline. Cleanup removes only expired data in existing retention windows. A rollback to the
previous image can resume the prior synchronous cleanup behavior.
