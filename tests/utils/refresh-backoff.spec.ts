import { expect, test } from 'bun:test';
import {
  REFRESH_ERROR_THRESHOLD,
  refreshRetryDelay,
  shouldShowRefreshError,
} from '@/shared/realtime/refresh-backoff';

test('backs off failed refreshes from three to thirty seconds', () => {
  expect([1, 2, 3, 4, 5, 9].map(refreshRetryDelay)).toEqual([
    3_000, 6_000, 12_000, 24_000, 30_000, 30_000,
  ]);
});

test('keeps loaded records on screen through brief refresh failures', () => {
  expect(shouldShowRefreshError(false, 0)).toBe(false);
  expect(shouldShowRefreshError(false, 1)).toBe(true);
  expect(shouldShowRefreshError(true, 1)).toBe(false);
  expect(shouldShowRefreshError(true, REFRESH_ERROR_THRESHOLD - 1)).toBe(false);
  expect(shouldShowRefreshError(true, REFRESH_ERROR_THRESHOLD)).toBe(true);
});
