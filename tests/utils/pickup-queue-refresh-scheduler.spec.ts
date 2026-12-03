import { expect, test } from 'bun:test';
import { createPickupQueueRefreshScheduler } from '@/shared/shipments/pickup-queue-refresh-scheduler';

test('coalesces bursts and refreshes again when a change arrives during a read', async () => {
  const first = Promise.withResolvers<void>();
  const started = Promise.withResolvers<void>();
  const trailing = Promise.withResolvers<void>();
  let reads = 0;
  const scheduler = createPickupQueueRefreshScheduler(() => {
    reads += 1;
    if (reads === 1) {
      started.resolve();
      return first.promise;
    }
    trailing.resolve();
  }, 0);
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
