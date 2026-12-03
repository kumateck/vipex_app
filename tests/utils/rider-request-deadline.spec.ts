import { expect, test } from 'bun:test';
import { withRiderRequestDeadline } from '../../apps/mobile/src/features/rider/services/rider-request-deadline';

test('rider requests release the loading screen when a dependency hangs', async () => {
  await expect(
    withRiderRequestDeadline(() => new Promise(() => undefined), 5, 'Retry the request'),
  ).rejects.toThrow('Retry the request');
  await expect(
    withRiderRequestDeadline(() => Promise.resolve('recovered'), 5, 'Retry the request'),
  ).resolves.toBe('recovered');
});
