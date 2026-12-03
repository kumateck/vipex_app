/** Collapse bursts and keep a trailing refresh for changes that arrive during a read. */
export function createPickupQueueRefreshScheduler(refresh: () => unknown, debounceMs = 100) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let reading = false;
  let pending = false;
  let active = true;

  function request() {
    if (!active) return;
    pending = true;
    if (reading || timer !== undefined) return;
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
        if (pending) request();
      }
    }, debounceMs);
  }

  return {
    request,
    close: () => {
      active = false;
      if (timer !== undefined) clearTimeout(timer);
      pending = false;
    },
  };
}
