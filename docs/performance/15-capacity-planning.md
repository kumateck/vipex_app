# Capacity planning

First validate the reported 150-user workload on a production-equivalent four-vCPU shared setup.
Measure sustained host CPU against the 65% target, read p95 against 500 ms, and transaction p95
against one second excluding provider delays. Observe available RAM, CPU steal, disk saturation,
rejection rates, committed throughput and staff workflow success. Confirm recovery after spikes.

Then test 250 and 500 before assessing 750 and 1,000. If CPU steal or shared host contention
dominates, compare dedicated CPU and a separate database host with the same workload. If query
time dominates, tune the measured plans and verify their write cost. Evaluate dedicated workers
or read replicas when recorded queue/report work warrants the extra operational overhead.
Connection counts and infrastructure budgets must be allocated across all applications. There is
no evidence yet that this hardware meets 500 concurrent users.
