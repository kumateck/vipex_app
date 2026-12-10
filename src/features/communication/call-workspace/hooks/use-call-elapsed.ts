import { useEffect, useState } from 'react';
import { elapsedLabel } from '../utils/call-state';

/** Ticking mm:ss since the call started; null until it starts or after it ends. */
export function useCallElapsed(startedAt: string | null | undefined, ended = false) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!startedAt || ended) return;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [startedAt, ended]);
  return elapsedLabel(startedAt, now);
}
