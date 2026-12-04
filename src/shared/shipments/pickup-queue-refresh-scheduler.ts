/**
 * Collapse bursts and keep a trailing refresh for changes that arrive during a read.
 * `minGapMs` spaces the end of one read from the start of the next, so a busy branch
 * cannot drive back-to-back list reads.
 */
export function createPickupQueueRefreshScheduler(
  refresh: () => unknown,
  debounceMs = 100,
  minGapMs = 2_000,
) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let reading = false;
  let pending = false;
  let active = true;
  let paused = false;
  let lastFinishedAt = Number.NEGATIVE_INFINITY;

  function request() {
    if (!active) return;
    pending = true;
    if (paused || reading || timer !== undefined) return;
    const delay = Math.max(debounceMs, lastFinishedAt + minGapMs - Date.now());
    timer = setTimeout(async () => {
      timer = undefined;
      reading = true;
      pending = false;
      try {
        await refresh();
      } catch {
        // The queue loader presents its own error and retry action.
      } finally {
        reading = false;
        lastFinishedAt = Date.now();
        if (pending) request();
      }
    }, delay);
  }

  return {
    request,
    setPaused(next: boolean) {
      if (paused === next) return;
      paused = next;
      if (paused) {
        clearTimeout(timer);
        timer = undefined;
      } else if (pending) request();
    },
    close: () => {
      active = false;
      if (timer !== undefined) clearTimeout(timer);
      pending = false;
    },
  };
}
