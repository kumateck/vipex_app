import { describe, expect, it } from 'bun:test';
import { sessionUserId } from './session-user';

describe('sessionUserId', () => {
  it('uses the login id, then the token subject', () => {
    expect(sessionUserId({ id: 'u1' })).toBe('u1');
    expect(sessionUserId({ id: '', sub: 'u2' })).toBe('u2');
    expect(sessionUserId({ id: ' ' })).toBeNull();
    expect(sessionUserId(null)).toBeNull();
  });
});
