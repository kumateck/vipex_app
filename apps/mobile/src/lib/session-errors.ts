/** The server says this session can no longer be used (sign in again). */
export function isSessionExpiredError(error: unknown) {
  if (!(error instanceof Error)) return false;
  const message = error.message.toLowerCase();
  return (
    message.includes('token revoked') ||
    message.includes('invalid refresh token') ||
    message.includes('session expired') ||
    message.includes('device blocked') ||
    message.includes('device revoked') ||
    message.includes('device permanently denied') ||
    message.includes('unauthorized') ||
    message.includes('(401)')
  );
}

/**
 * Whether a failed start-up check should sign the person out. Only an answer from the server
 * that rejects the session or this device does; no signal, a timeout or a server error keeps
 * the saved session so the app still opens offline.
 */
export function shouldSignOutAfterStartupCheck(error: unknown) {
  if (isSessionExpiredError(error)) return true;
  // ApiRequestError carries the HTTP status (null when nothing came back).
  const status = error instanceof Error ? (error as Error & { status?: unknown }).status : null;
  return status === 401 || status === 403;
}
