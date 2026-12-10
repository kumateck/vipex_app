import { sessionBranchKey, type BranchSwitchChoice } from '@/shared/auth/branch-switch';
import type { SessionState, TokenPair } from '@mobile/types/auth';

export type RefreshedSession = TokenPair & { user?: SessionState['user'] };

type RefreshFn = (
  refreshToken: string,
  switchBranch?: BranchSwitchChoice,
) => Promise<RefreshedSession>;

type Remembered = { result: RefreshedSession; at: number };

/** How long a used refresh token keeps pointing at the session it was swapped for. */
export const ROTATION_MEMORY_MS = 60_000;
const MAX_REMEMBERED = 16;

/**
 * One refresh per refresh token. The server rotates a refresh token on every use and answers
 * "Token revoked" to a second use, so:
 * - callers that need a refresh while one is in flight for the same token share it;
 * - a caller that still holds a token that was already swapped (its 401 came back after the
 *   refresh finished) gets the newest session instead of sending the used token again.
 */
export function createRefreshCoordinator(
  refresh: RefreshFn,
  options: { now?: () => number; memoryMs?: number } = {},
) {
  const now = options.now ?? Date.now;
  const memoryMs = options.memoryMs ?? ROTATION_MEMORY_MS;
  const inFlight = new Map<string, Promise<RefreshedSession>>();
  const rotated = new Map<string, Remembered>();

  function remembered(token: string) {
    const entry = rotated.get(token);
    if (!entry) return null;
    if (now() - entry.at > memoryMs) {
      rotated.delete(token);
      return null;
    }
    return entry.result;
  }

  /** The newest session a used token leads to, following later rotations. */
  function newestFrom(token: string): RefreshedSession | null {
    let result = remembered(token);
    const seen = new Set<string>([token]);
    while (result && !seen.has(result.refreshToken)) {
      seen.add(result.refreshToken);
      const next = remembered(result.refreshToken);
      if (!next) break;
      // Keep the user from the step that had one, so a later plain refresh does not drop it.
      result = { ...next, user: next.user ?? result.user };
    }
    return result;
  }

  function remember(token: string, result: RefreshedSession) {
    rotated.delete(token);
    rotated.set(token, { result, at: now() });
    while (rotated.size > MAX_REMEMBERED) {
      const oldest = rotated.keys().next().value;
      if (oldest === undefined) break;
      rotated.delete(oldest);
    }
  }

  function refreshOnce(token: string, switchBranch?: BranchSwitchChoice) {
    const existing = inFlight.get(token);
    if (existing) return existing;
    if (!switchBranch) {
      const known = newestFrom(token);
      if (known) {
        const inFlightNewest = inFlight.get(known.refreshToken);
        return inFlightNewest ?? Promise.resolve(known);
      }
    }
    const promise = refresh(token, switchBranch)
      .then((result) => {
        remember(token, result);
        return result;
      })
      .finally(() => {
        if (inFlight.get(token) === promise) inFlight.delete(token);
      });
    inFlight.set(token, promise);
    return promise;
  }

  return {
    refreshOnce,
    isRefreshing: (token: string) => inFlight.has(token),
    /** Drop every remembered rotation, for sign-out. */
    forget() {
      rotated.clear();
    },
  };
}

/** A request rejected because the access token is missing, expired or not accepted. */
export function isUnauthorizedError(error: unknown) {
  if (!(error instanceof Error)) return false;
  const status = (error as Error & { status?: unknown }).status;
  if (status === 401) return true;
  return error.message.includes('401') || error.message.toLowerCase().includes('unauthorized');
}

/**
 * Runs a request with the session's access token. On a 401 it refreshes once (shared with any
 * other request that hit the same 401) and retries with the refreshed session.
 */
export async function runWithSessionRefresh<T>(input: {
  session: SessionState;
  run: (accessToken: string) => Promise<T>;
  updateSession: (next: SessionState) => Promise<void>;
  refreshOnce: (refreshToken: string) => Promise<RefreshedSession>;
}): Promise<T> {
  const { session, run, updateSession } = input;
  if (!session.accessToken) throw new Error('Missing access token');

  try {
    return await run(session.accessToken);
  } catch (error) {
    if (!isUnauthorizedError(error) || !session.refreshToken) throw error;

    const refreshed = await input.refreshOnce(session.refreshToken);
    const next: SessionState = {
      user: refreshed.user ?? session.user,
      accessToken: refreshed.accessToken,
      refreshToken: refreshed.refreshToken,
    };
    if (sessionBranchKey(next.user) !== sessionBranchKey(session.user)) {
      throw new Error('Branch changed. Reopen the screen and try again.');
    }
    await updateSession(next);
    return run(refreshed.accessToken);
  }
}
