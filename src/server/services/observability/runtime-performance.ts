import { monitorEventLoopDelay } from 'node:perf_hooks';
import { logger } from '@/server/utils/logger';
import { positiveEnvInteger } from '@/server/utils/positive-env-integer';

export type Workload = 'publicSelfService' | 'reports' | 'other';
const workloads: Workload[] = ['publicSelfService', 'reports', 'other'];
const boundsMs = [10, 25, 50, 100, 250, 500, 1000, 2500, 5000, 10000, 60000];
const counters = {
  publicSelfService: createCounters(),
  reports: createCounters(),
  other: createCounters(),
};
function createCounters() {
  return {
    active: 0,
    peak: 0,
    completed: 0,
    errors: 0,
    rejected: 0,
    latency: boundsMs.map(() => 0),
  };
}

export function getActiveWorkload(workload: Workload) {
  return counters[workload].active;
}

export function recordAdmissionRejection(workload: Workload) {
  counters[workload].rejected += 1;
}

export function recordAdmission(workload: Workload) {
  const stats = counters[workload];
  stats.active += 1;
  stats.peak = Math.max(stats.active, stats.peak);
  const startedAt = performance.now();
  return (status: number) => {
    stats.active -= 1;
    stats.completed += 1;
    if (status >= 500) stats.errors += 1;
    const elapsed = performance.now() - startedAt;
    const index = boundsMs.findIndex((bound) => elapsed <= bound);
    stats.latency[index >= 0 ? index : boundsMs.length - 1]! += 1;
  };
}

function percentile(buckets: number[], total: number, p: number) {
  if (!total) return null;
  let observed = 0;
  return boundsMs[buckets.findIndex((count) => (observed += count) >= total * p)] ?? null;
}

let timer: ReturnType<typeof setInterval> | undefined;
let loop: ReturnType<typeof monitorEventLoopDelay> | undefined;

export function startPerformanceSampling() {
  if (timer) return;
  const intervalMs =
    positiveEnvInteger(process.env, 'APP_PERFORMANCE_SAMPLE_SECONDS', {
      defaultValue: process.env.NODE_ENV === 'production' ? 60 : 0,
      min: 0,
      max: 3600,
    }) * 1000;
  if (!intervalMs) return;
  loop = monitorEventLoopDelay({ resolution: 50 });
  loop.enable();
  let lastCpu = process.cpuUsage();
  let lastSample = performance.now();
  timer = setInterval(() => {
    const elapsedMs = performance.now() - lastSample;
    lastSample += elapsedMs;
    const cpu = process.cpuUsage(lastCpu);
    lastCpu = process.cpuUsage();
    const stats = Object.fromEntries(
      workloads.map((workload) => {
        const counter = counters[workload];
        const data = {
          active: counter.active,
          peak: counter.peak,
          completed: counter.completed,
          serverErrors: counter.errors,
          rejected: counter.rejected,
          p50UpperMs: percentile(counter.latency, counter.completed, 0.5),
          p95UpperMs: percentile(counter.latency, counter.completed, 0.95),
          p99UpperMs: percentile(counter.latency, counter.completed, 0.99),
        };
        Object.assign(counter, createCounters(), { active: data.active, peak: data.active });
        return [workload, data];
      }),
    );
    logger.info(
      {
        intervalMs: Math.round(elapsedMs),
        cpuCorePercent: Math.round((cpu.user + cpu.system) / (elapsedMs * 10)),
        rssBytes: process.memoryUsage.rss(),
        eventLoopP95Ms: Math.round((loop?.percentile(95) ?? 0) / 1_000_000),
        workloads: stats,
      },
      'app-performance-sample',
    );
    loop?.reset();
  }, intervalMs);
  (timer as unknown as { unref?: () => void }).unref?.();
}

export function stopPerformanceSampling() {
  clearInterval(timer);
  timer = undefined;
  loop?.disable();
  loop = undefined;
}
