import { useCallback, useEffect, useRef, useState } from 'react';
import { api, clearApiInFlightRequests } from '@/services/api';
import { sessionBranchKey } from '@/shared/auth/branch-switch';
import { store } from '@/store';
import { useAuthStore } from '@/stores/auth-store';
import { monitorDesktopDeviceAccess, verifyDesktopDeviceAccess } from '../services';

type VerificationState = { session: string; status: 'allowed' | 'unavailable'; verified: boolean };

function verificationSession(state: ReturnType<typeof useAuthStore.getState>) {
  return `${state.sessionVersion}:${sessionBranchKey(state.user)}`;
}

export function useDesktopDeviceAccess() {
  const accessToken = useAuthStore((state) => state.accessToken);
  const session = useAuthStore(verificationSession);
  const [verification, setVerification] = useState<VerificationState | null>(null);
  const checkRef = useRef<(() => Promise<void>) | null>(null);
  const isDesktopRuntime =
    typeof navigator !== 'undefined' && navigator.userAgent.includes('Electron/');

  useEffect(() => {
    if (!isDesktopRuntime || !accessToken) return;
    const monitor = monitorDesktopDeviceAccess(
      () => verifyDesktopDeviceAccess(accessToken),
      (result) => {
        const current = useAuthStore.getState();
        if (current.accessToken !== accessToken || verificationSession(current) !== session) return;
        if (result === 'denied') {
          clearApiInFlightRequests();
          store.dispatch(api.util.resetApiState());
          current.logout();
          return;
        }
        if (result !== 'superseded') {
          setVerification((previous) => ({
            session,
            status: result,
            verified: result === 'allowed' || (previous?.session === session && previous.verified),
          }));
        }
      },
    );
    checkRef.current = monitor.check;
    return () => {
      checkRef.current = null;
      monitor.stop();
    };
  }, [accessToken, isDesktopRuntime, session]);

  const needsVerification = isDesktopRuntime && Boolean(accessToken);
  const current = verification?.session === session ? verification : null;
  const isBlocked = needsVerification && current?.status !== 'allowed';
  const retry = useCallback(() => void checkRef.current?.(), []);

  return {
    isBlocked,
    isUnavailable: current?.status === 'unavailable',
    canMountWorkspace: !needsVerification || current?.verified === true,
    workspaceKey: isDesktopRuntime ? session : undefined,
    retry,
  };
}
