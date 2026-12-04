/** Consecutive failed background refreshes tolerated before a screen that has data shows an error. */
export const REFRESH_ERROR_THRESHOLD = 3;

const BASE_RETRY_MS = 3_000;
const MAX_RETRY_MS = 30_000;

/** Delay before the next attempt after `failures` consecutive failures: 3s, 6s, 12s, 24s, then 30s. */
export function refreshRetryDelay(failures: number) {
  return Math.min(MAX_RETRY_MS, BASE_RETRY_MS * 2 ** Math.max(0, failures - 1));
}

/**
 * A screen with nothing loaded reports the first failure. A screen already showing records keeps
 * them and reports only repeated failures, so a slow or dropped refresh does not flash an error.
 */
export function shouldShowRefreshError(hasData: boolean, failures: number) {
  return failures > 0 && (!hasData || failures >= REFRESH_ERROR_THRESHOLD);
}
