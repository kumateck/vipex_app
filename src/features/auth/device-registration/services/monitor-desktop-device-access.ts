import { refreshRetryDelay } from '@/shared/realtime/refresh-backoff';
import type { DesktopVerificationResult } from './verify-desktop-device-access';

const POLICY_CHECK_MS = 60_000;

export function monitorDesktopDeviceAccess(
  verify: () => Promise<DesktopVerificationResult>,
  onResult: (result: DesktopVerificationResult) => void,
) {
  let active = true;
  let checking = false;
  let failures = 0;
  let timer: number | undefined;

  const check = async () => {
    if (!active || checking) return;
    checking = true;
    window.clearTimeout(timer);
    try {
      const result = await verify();
      if (!active) return;
      onResult(result);
      if (!active || result === 'denied') return;
      failures = result === 'unavailable' ? failures + 1 : 0;
      timer = window.setTimeout(check, failures ? refreshRetryDelay(failures) : POLICY_CHECK_MS);
    } finally {
      checking = false;
    }
  };

  window.addEventListener('focus', check);
  window.addEventListener('online', check);
  void check();

  return {
    check,
    stop: () => {
      active = false;
      window.clearTimeout(timer);
      window.removeEventListener('focus', check);
      window.removeEventListener('online', check);
    },
  };
}
