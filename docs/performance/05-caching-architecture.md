# Caching architecture

The existing cache abstraction chooses a configured Redis client or a process-local store.
Production Redis availability and Redis latency are unverified. The scope of this pass leaves
cache semantics unchanged. The self-service receipt and continuation use the SQL store across
processes, and customer phone lookup remains authoritative.

Start any measured cache trial with public reference options keyed by company, branch and schema
version. Revalidate branch activation and receiving eligibility for each authoritative action.
Invalidate after committed branch/location edits and use bounded maps, single-flight fills,
jittered TTLs and low-cardinality hit, miss, failure and eviction counts. Candidate starting TTLs
are five to ten minutes for suitable reference options. Permission revocation and financial
balances require immediate authoritative checks and are outside the cache trial. On Redis outage,
validate rate-limit semantics separately from the availability of optional cached reads.
