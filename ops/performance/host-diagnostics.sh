#!/usr/bin/env bash
set -euo pipefail

container=${1:-vipex_app_prod}
if [[ ! $container =~ ^[a-zA-Z0-9][a-zA-Z0-9_.-]*$ ]]; then
  printf 'Provide a Docker container name.\n' >&2
  exit 2
fi

date -u '+%Y-%m-%dT%H:%M:%SZ'
for counter in loadavg meminfo pressure/cpu pressure/memory pressure/io; do
  [[ ! -r /proc/$counter ]] || { printf '\n/proc/%s\n' "$counter"; cat "/proc/$counter"; }
done
if command -v vmstat >/dev/null; then vmstat 1 3; fi
if command -v iostat >/dev/null; then iostat -dx 1 2; fi
if command -v docker >/dev/null; then
  docker stats --no-stream --format '{{.CPUPerc}} {{.MemUsage}} {{.BlockIO}} {{.PIDs}}' "$container"
  docker inspect --format 'image={{.Image}} running={{.State.Running}} restarts={{.RestartCount}} oom={{.State.OOMKilled}} cpu_quota={{.HostConfig.NanoCpus}} memory_limit={{.HostConfig.Memory}}' "$container"
  docker exec "$container" sh -c 'for file in /sys/fs/cgroup/cpu.stat /sys/fs/cgroup/cpu/cpu.stat /sys/fs/cgroup/memory.events; do if [ -r "$file" ]; then cat "$file"; fi; done'
fi
