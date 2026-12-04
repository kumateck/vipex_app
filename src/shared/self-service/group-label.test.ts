import { describe, expect, test } from 'bun:test';
import { formatSelfServiceGroupCode, formatSelfServiceGroupLabel } from './group-label';

describe('self-service group label', () => {
  test('shortens the group id into an eight-character code', () => {
    expect(formatSelfServiceGroupCode('4k7q9a2b-1111-4222-8333-944455556666')).toBe('4K7Q9A2B');
  });

  test('labels grouped drafts and ignores single drafts', () => {
    expect(
      formatSelfServiceGroupLabel({
        groupId: '4k7q9a2b-1111-4222-8333-944455556666',
        groupPosition: 2,
        groupSize: 4,
      }),
    ).toBe('Group 4K7Q9A2B · 2 of 4');
    expect(formatSelfServiceGroupLabel({ groupId: null })).toBeNull();
    expect(formatSelfServiceGroupLabel({})).toBeNull();
  });
});
