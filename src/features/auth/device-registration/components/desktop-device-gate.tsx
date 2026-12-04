import { Activity, type ReactNode } from 'react';
import { useDesktopDeviceAccess } from '../hooks';

export function DesktopDeviceGate({ children }: { children: ReactNode }) {
  const { isBlocked, isUnavailable, canMountWorkspace, workspaceKey, retry } =
    useDesktopDeviceAccess();
  return (
    <>
      {canMountWorkspace ? (
        <Activity key={workspaceKey} mode={isBlocked ? 'hidden' : 'visible'}>
          {children}
        </Activity>
      ) : null}
      {isBlocked ? (
        <div className="flex min-h-screen flex-col items-center justify-center gap-3 p-6 text-center text-sm">
          <p role="status">
            {isUnavailable
              ? 'Unable to verify this device right now. Retrying automatically.'
              : 'Checking company device policy…'}
          </p>
          {isUnavailable ? (
            <button type="button" onClick={retry} className="rounded border px-4 py-2">
              Retry
            </button>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
