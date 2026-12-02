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
if command -v pidstat >/dev/null; then
  printf '\nPID CPU%% COMMAND (3-second average)\n'
  LC_ALL=C pidstat -u 1 3 | awk '
    $1 == "Average:" && $NF == "Command" {
      for (i = 1; i <= NF; ++i) {
        if ($i == "PID") pid = i
        if ($i == "%CPU") cpu = i
      }
      command = NF
      next
    }
    $1 == "Average:" && pid && cpu && $pid ~ /^[0-9]+$/ { print $pid, $cpu, $command }
  ' | sort -k2,2nr | sed -n '1,12p' || printf 'process_cpu=unavailable\n'
fi
if command -v docker >/dev/null; then
  docker stats --no-stream --format 'table {{.Name}}\t{{.CPUPerc}}\t{{.MemUsage}}\t{{.BlockIO}}\t{{.PIDs}}'
  docker inspect --format 'image={{.Image}} started={{.State.StartedAt}} running={{.State.Running}} restarts={{.RestartCount}} oom={{.State.OOMKilled}} cpu_quota={{.HostConfig.NanoCpus}} memory_limit={{.HostConfig.Memory}}' "$container"
  docker exec "$container" sh -c 'for file in /sys/fs/cgroup/cpu.stat /sys/fs/cgroup/cpu/cpu.stat /sys/fs/cgroup/memory.events; do if [ -r "$file" ]; then printf "\n%s\n" "$file"; cat "$file"; fi; done'
  if ! docker exec "$container" bun -e 'console.log("redis_configured=" + Boolean(process.env.REDIS_URL))'; then
    printf 'redis_configured=unavailable\n'
  fi
fi
