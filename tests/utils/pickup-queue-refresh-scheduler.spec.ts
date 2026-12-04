import { expect, test } from 'bun:test';
import { createPickupQueueRefreshScheduler } from '@/shared/shipments/pickup-queue-refresh-scheduler';

test('coalesces bursts and refreshes again when a change arrives during a read', async () => {
  const first = Promise.withResolvers<void>();
  const started = Promise.withResolvers<void>();
  const trailing = Promise.withResolvers<void>();
  let reads = 0;
  const scheduler = createPickupQueueRefreshScheduler(
    () => {
      reads += 1;
      if (reads === 1) {
        started.resolve();
        return first.promise;
      }
      trailing.resolve();
    },
    0,
    0,
  );
  try {
    scheduler.request();
    scheduler.request();
    await started.promise;
    expect(reads).toBe(1);
    scheduler.request();
    scheduler.request();
    expect(reads).toBe(1);
    first.resolve();
    await trailing.promise;
    expect(reads).toBe(2);
  } finally {
    scheduler.close();
  }
});

test('waits the minimum gap after a read before the next refresh', async () => {
  const finishedAt: number[] = [];
  const second = Promise.withResolvers<void>();
  const scheduler = createPickupQueueRefreshScheduler(
    () => {
      finishedAt.push(Date.now());
      if (finishedAt.length === 2) second.resolve();
    },
    0,
    150,
  );
  try {
    scheduler.request();
    await Bun.sleep(20);
    expect(finishedAt).toHaveLength(1);
    scheduler.request();
    scheduler.request();
    await Bun.sleep(50);
    expect(finishedAt).toHaveLength(1);
    await second.promise;
    expect(finishedAt[1]! - finishedAt[0]!).toBeGreaterThanOrEqual(140);
    expect(finishedAt).toHaveLength(2);
  } finally {
    scheduler.close();
  }
});
