import { describe, expect, test } from 'bun:test';
import { assignBranchBookingPrefixes } from './branch-booking-prefix';

describe('branch booking prefixes', () => {
  test('reserves natural prefixes and resolves shared prefixes predictably', () => {
    const rows = ['Tamale', 'Techiman', 'Tano', 'Takoradi'].map((name) => ({
      id: name,
      name,
      bookingCodePrefix: null,
      isDeleted: false,
    }));
    const prefixes = assignBranchBookingPrefixes(rows);
    expect(prefixes.get('Tamale')).toBe('TA');
    expect(prefixes.get('Techiman')).toBe('TE');
    expect(prefixes.get('Tano')).toBe('TN');
    expect(prefixes.get('Takoradi')).toBe('TK');
  });

  test('reserves a prefix already printed for a renamed or archived branch', () => {
    const prefixes = assignBranchBookingPrefixes([
      { id: 'first', name: 'Renamed', bookingCodePrefix: 'TA', isDeleted: true },
      { id: 'later', name: 'Tamale', bookingCodePrefix: null, isDeleted: false },
    ]);
    expect(prefixes.get('later')).toBe('TM');
  });
});
