import { expect, spyOn, test } from 'bun:test';
import { useState } from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { DesktopDeviceGate } from '@/features/auth/device-registration';
import { refreshAuthSession } from '@/features/auth/session';
import { useAuthStore, type AuthUser } from '@/stores/auth-store';

const user = {
  id: 'staff-1',
  company: { id: 'company-1' },
  branch: { id: 'branch-1' },
} as AuthUser;

function Workspace() {
  const [draft, setDraft] = useState('new draft');
  return <button onClick={() => setDraft('open parcel draft')}>{draft}</button>;
}

test('desktop keeps its workspace across token renewal and restores the same draft after an outage', async () => {
  const windowDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const navigatorDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  const actDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'IS_REACT_ACT_ENVIRONMENT');
  const restore = (key: string, previous: PropertyDescriptor | undefined) => {
    if (previous) Object.defineProperty(globalThis, key, previous);
    else Reflect.deleteProperty(globalThis, key);
  };
  const desktopWindow = Object.assign(new EventTarget(), { setTimeout, clearTimeout });
  Object.defineProperty(globalThis, 'window', { value: desktopWindow, configurable: true });
  Object.defineProperty(globalThis, 'navigator', {
    value: { userAgent: 'Electron/39.0.0' },
    configurable: true,
  });
  Object.defineProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT', {
    value: true,
    configurable: true,
  });
  const allowed = () => Response.json({ required: true });
  const firstCheck = Promise.withResolvers<Response>();
  const rotatedCheck = Promise.withResolvers<Response>();
  let checkPolicy = () => firstCheck.promise;
  const request = Object.assign(() => checkPolicy(), { preconnect: fetch.preconnect });
  const policy = spyOn(globalThis, 'fetch').mockImplementation(request);
  let renderer: ReactTestRenderer | undefined;
  try {
    useAuthStore.getState().setAuth({ user, accessToken: 'old', refreshToken: 'refresh' });
    await act(async () => {
      renderer = create(
        <DesktopDeviceGate>
          <Workspace />
        </DesktopDeviceGate>,
      );
    });
    const visible = () => JSON.stringify(renderer?.toJSON());
    expect(visible()).toContain('Checking company device policy');
    expect(visible()).not.toContain('new draft');

    await act(async () => firstCheck.resolve(allowed()));
    await act(async () => renderer!.root.findByType('button').props.onClick());
    expect(visible()).toContain('open parcel draft');

    checkPolicy = () => rotatedCheck.promise;
    await act(async () => {
      await refreshAuthSession(async () =>
        Response.json({ user, tokens: { accessToken: 'new', refreshToken: 'next-refresh' } }),
      );
    });
    expect(visible()).toContain('open parcel draft');
    expect(visible()).not.toContain('Checking company device policy');

    await act(async () => rotatedCheck.resolve(new Response(null, { status: 503 })));
    expect(visible()).toContain('Retrying automatically');
    expect(visible()).not.toContain('open parcel draft');
    expect(useAuthStore.getState().accessToken).toBe('new');

    checkPolicy = async () => allowed();
    await act(async () => {
      await Bun.sleep(3_050);
    });
    expect(visible()).toContain('open parcel draft');

    checkPolicy = async () => new Response(null, { status: 503 });
    await act(async () => {
      desktopWindow.dispatchEvent(new Event('focus'));
    });
    expect(visible()).not.toContain('open parcel draft');

    checkPolicy = async () => allowed();
    await act(async () => {
      desktopWindow.dispatchEvent(new Event('online'));
    });
    expect(visible()).toContain('open parcel draft');

    checkPolicy = async () => new Response(null, { status: 403 });
    await act(async () => {
      desktopWindow.dispatchEvent(new Event('focus'));
    });
    expect(useAuthStore.getState().accessToken).toBeNull();
    expect(visible()).not.toContain('open parcel draft');
  } finally {
    await act(async () => {
      renderer?.unmount();
    });
    useAuthStore.getState().logout();
    policy.mockRestore();
    restore('window', windowDescriptor);
    restore('navigator', navigatorDescriptor);
    restore('IS_REACT_ACT_ENVIRONMENT', actDescriptor);
  }
});
