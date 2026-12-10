import { describe, expect, it } from 'bun:test';
import type { SessionState } from '@mobile/types/auth';
import {
  createRefreshCoordinator,
  isUnauthorizedError,
  runWithSessionRefresh,
  type RefreshedSession,
} from './session-refresh';

const USER = { id: 'u1', email: 'rider@example.test', branchId: 'b1', companyId: 'c1' };

/** A fake server that rotates refresh tokens and rejects a used one, like /auth/refresh. */
function fakeServer() {
  let generation = 0;
  const live = new Set(['r0']);
  const calls: string[] = [];
  let release: (() => void) | null = null;
  let held = false;
  async function refresh(token: string): Promise<RefreshedSession> {
    calls.push(token);
    if (held) await new Promise<void>((resolve) => (release = resolve));
    if (!live.has(token)) throw Object.assign(new Error('Token revoked (401)'), { status: 401 });
    live.delete(token);
    generation += 1;
    live.add(`r${generation}`);
    return { accessToken: `a${generation}`, refreshToken: `r${generation}`, user: USER };
  }
  return {
    refresh,
    calls,
    hold: () => (held = true),
    letGo: () => {
      held = false;
      release?.();
    },
  };
}

function unauthorized() {
  return Object.assign(new Error('Unauthorized (401)'), { status: 401 });
}

/** A request that rejects every access token except the ones listed. */
function endpoint(valid: Set<string>) {
  const seen: string[] = [];
  return {
    seen,
    run: async (token: string) => {
      seen.push(token);
      if (!valid.has(token)) throw unauthorized();
      return token;
    },
  };
}

const STALE: SessionState = { user: USER, accessToken: 'a0', refreshToken: 'r0' };

describe('session refresh coordinator', () => {
  it('shares one refresh between 401s that arrive together', async () => {
    const server = fakeServer();
    const coordinator = createRefreshCoordinator(server.refresh);
    server.hold();
    const first = coordinator.refreshOnce('r0');
    const second = coordinator.refreshOnce('r0');
    server.letGo();
    const [a, b] = await Promise.all([first, second]);
    expect(server.calls).toEqual(['r0']);
    expect(a.refreshToken).toBe('r1');
    expect(b.refreshToken).toBe('r1');
  });

  it('does not reuse a refresh token after it was swapped', async () => {
    const server = fakeServer();
    const coordinator = createRefreshCoordinator(server.refresh);
    await coordinator.refreshOnce('r0');
    // A slower request still holding r0 gets its 401 after the refresh finished.
    const late = await coordinator.refreshOnce('r0');
    expect(server.calls).toEqual(['r0']);
    expect(late.accessToken).toBe('a1');
  });

  it('follows later rotations to the newest session', async () => {
    const server = fakeServer();
    const coordinator = createRefreshCoordinator(server.refresh);
    await coordinator.refreshOnce('r0');
    await coordinator.refreshOnce('r1');
    expect((await coordinator.refreshOnce('r0')).refreshToken).toBe('r2');
    expect(server.calls).toEqual(['r0', 'r1']);
  });

  it('waits for the newest refresh when it is still in flight', async () => {
    const server = fakeServer();
    const coordinator = createRefreshCoordinator(server.refresh);
    await coordinator.refreshOnce('r0');
    server.hold();
    const newer = coordinator.refreshOnce('r1');
    const late = coordinator.refreshOnce('r0');
    server.letGo();
    expect((await late).refreshToken).toBe('r2');
    expect((await newer).refreshToken).toBe('r2');
    expect(server.calls).toEqual(['r0', 'r1']);
  });

  it('forgets swapped tokens after the memory window and on sign-out', async () => {
    let clock = 0;
    const server = fakeServer();
    const coordinator = createRefreshCoordinator(server.refresh, { now: () => clock });
    await coordinator.refreshOnce('r0');
    clock = 61_000;
    await expect(coordinator.refreshOnce('r0')).rejects.toThrow('Token revoked');

    const again = createRefreshCoordinator(fakeServer().refresh);
    await again.refreshOnce('r0');
    again.forget();
    await expect(again.refreshOnce('r0')).rejects.toThrow('Token revoked');
  });

  it('sends a branch switch even when the token has a remembered rotation', async () => {
    const server = fakeServer();
    const coordinator = createRefreshCoordinator(server.refresh);
    await coordinator.refreshOnce('r0');
    await expect(
      coordinator.refreshOnce('r0', { branchId: 'b2', locationId: null }),
    ).rejects.toThrow('Token revoked');
  });

  it('lets a failed refresh be tried again', async () => {
    let fail = true;
    const coordinator = createRefreshCoordinator(async () => {
      if (fail) throw new Error('Network request failed');
      return { accessToken: 'a1', refreshToken: 'r1', user: USER };
    });
    await expect(coordinator.refreshOnce('r0')).rejects.toThrow('Network');
    fail = false;
    expect((await coordinator.refreshOnce('r0')).refreshToken).toBe('r1');
  });
});

describe('requests with an expired access token', () => {
  it('cold start: concurrent and late 401s refresh once and retry with the new session', async () => {
    const server = fakeServer();
    const coordinator = createRefreshCoordinator(server.refresh);
    const api = endpoint(new Set(['a1']));
    const saved: SessionState[] = [];
    const call = () =>
      runWithSessionRefresh({
        session: STALE,
        run: api.run,
        updateSession: async (next) => void saved.push(next),
        refreshOnce: coordinator.refreshOnce,
      });

    const [ringing, rider] = await Promise.all([call(), call()]);
    const late = await call();
    expect([ringing, rider, late]).toEqual(['a1', 'a1', 'a1']);
    expect(server.calls).toEqual(['r0']);
    expect(saved.every((s) => s.refreshToken === 'r1')).toBe(true);
  });

  it('does not refresh for errors other than 401', async () => {
    const server = fakeServer();
    await expect(
      runWithSessionRefresh({
        session: STALE,
        run: async () => {
          throw Object.assign(new Error('Forbidden (403)'), { status: 403 });
        },
        updateSession: async () => {},
        refreshOnce: createRefreshCoordinator(server.refresh).refreshOnce,
      }),
    ).rejects.toThrow('Forbidden');
    expect(server.calls).toEqual([]);
  });

  it('stops when the refreshed session is for another branch', async () => {
    await expect(
      runWithSessionRefresh({
        session: STALE,
        run: async () => {
          throw unauthorized();
        },
        updateSession: async () => {},
        refreshOnce: async () => ({
          accessToken: 'a1',
          refreshToken: 'r1',
          user: { ...USER, branchId: 'b2' },
        }),
      }),
    ).rejects.toThrow('Branch changed');
  });

  it('recognises 401 answers', () => {
    expect(isUnauthorizedError(unauthorized())).toBe(true);
    expect(isUnauthorizedError(Object.assign(new Error('Nope'), { status: 401 }))).toBe(true);
    expect(isUnauthorizedError(new Error('Request timed out'))).toBe(false);
  });
});
