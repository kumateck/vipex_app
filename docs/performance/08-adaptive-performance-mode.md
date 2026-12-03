# Adaptive performance mode

The implemented protection is static admission with automatic slot recovery. Automatic Normal,
Busy, High Load and Protection transitions and administrative overrides are pending multi-signal
staging results. CPU pressure alone never drives a server shutdown. Operational SIGTERM and
SIGINT stop accepting work, drain active connections and close PostgreSQL, with a bounded exit.

Before dynamic tuning, evaluate sustained cgroup CPU, event-loop p95, active and rejected public
requests, report latency, lock waits and memory together. Trial stricter public and reporting
limits before affecting staff operations. Define distinct entry and recovery thresholds, minimum
hold time, override expiry and a rollback switch. Run spike and recovery tests for every mode
including long-running staff transactions before enabling adaptive behavior.
