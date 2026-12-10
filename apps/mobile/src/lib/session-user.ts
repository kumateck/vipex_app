import type { AuthUser } from '@mobile/types/auth';

/**
 * The signed-in user's id. The login response carries `id`; `sub` only exists inside the
 * access token, so it is a fallback for sessions saved by older builds.
 */
export function sessionUserId(user: Pick<AuthUser, 'id' | 'sub'> | null | undefined) {
  return user?.id?.trim() || user?.sub?.trim() || null;
}
