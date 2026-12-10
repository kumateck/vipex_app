import { describe, expect, test } from 'bun:test';
import {
  SELF_SERVICE_CLAIM_HOLD_MS,
  SELF_SERVICE_MULTI_ENTRY_TTL_MS,
  claimedDraftExpiry,
} from './draft-expiry';

describe('self-service draft expiry', () => {
  const now = Date.UTC(2026, 11, 10, 9, 0);

  test('claiming gives at least the claim hold', () => {
    const soon = new Date(now + 5 * 60 * 1000);
    expect(claimedDraftExpiry(soon, now).getTime()).toBe(now + SELF_SERVICE_CLAIM_HOLD_MS);
  });

  test('claiming never shortens a later expiry', () => {
    const later = new Date(now + SELF_SERVICE_MULTI_ENTRY_TTL_MS);
    expect(claimedDraftExpiry(later, now)).toEqual(later);
  });

  test('multiple-entry drafts wait 4 hours (a one-entry draft waits 1 hour)', () => {
    expect(SELF_SERVICE_MULTI_ENTRY_TTL_MS).toBe(4 * 60 * 60 * 1000);
    expect(SELF_SERVICE_CLAIM_HOLD_MS).toBe(2 * 60 * 60 * 1000);
  });
});
