import { describe, expect, it } from 'bun:test';
import { isAlreadyActiveError, withEmail } from './password-recovery';

describe('password recovery helpers', () => {
  it('carries the typed email to the next page', () => {
    expect(withEmail('/reset', '')).toBe('/reset');
    expect(withEmail('/reset', 'a+b@x.com')).toBe('/reset?email=a%2Bb%40x.com');
  });

  it('recognises an already active account', () => {
    expect(
      isAlreadyActiveError({ data: { error: { message: 'User is not in invited state' } } }),
    ).toBe(true);
    expect(isAlreadyActiveError({ data: { message: 'Invalid OTP' } })).toBe(false);
    expect(isAlreadyActiveError(null)).toBe(false);
  });
});
