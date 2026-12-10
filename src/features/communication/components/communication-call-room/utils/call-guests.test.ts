import { describe, expect, test } from 'bun:test';
import { guestParticipants } from './call-guests';

const base = { joinedAt: '', isMuted: false, isVideoOff: true };

describe('guestParticipants', () => {
  test('keeps only guest identities and labels them', () => {
    const result = guestParticipants([
      { ...base, userId: 'u1', displayName: 'Ama' },
      { ...base, userId: 'guest-abc', displayName: 'Kofi' },
      { ...base, userId: 'guest-def', displayName: '' },
    ]);
    expect(result.map((item) => item.displayName)).toEqual(['Kofi (guest)', 'Guest']);
  });
});
