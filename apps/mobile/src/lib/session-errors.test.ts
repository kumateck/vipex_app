import { describe, expect, it } from 'bun:test';
import { shouldSignOutAfterStartupCheck } from './session-errors';

function apiError(status: number | null, message = 'Request failed') {
  return Object.assign(new Error(`${message}${status ? ` (${status})` : ''}`), { status });
}

describe('start-up session check', () => {
  it('signs out when the server rejects the session or device', () => {
    expect(shouldSignOutAfterStartupCheck(apiError(401, 'Unauthorized'))).toBe(true);
    expect(shouldSignOutAfterStartupCheck(apiError(403, 'Register this device'))).toBe(true);
    expect(shouldSignOutAfterStartupCheck(new Error('Invalid refresh token'))).toBe(true);
  });

  it('keeps the session when offline or the server fails', () => {
    expect(shouldSignOutAfterStartupCheck(apiError(null, 'Network request failed'))).toBe(false);
    expect(shouldSignOutAfterStartupCheck(apiError(500))).toBe(false);
    expect(shouldSignOutAfterStartupCheck(apiError(503))).toBe(false);
    expect(shouldSignOutAfterStartupCheck(new Error('Request timed out'))).toBe(false);
  });
});
