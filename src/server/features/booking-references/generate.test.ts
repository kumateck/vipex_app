import { describe, expect, test } from 'bun:test';
import {
  BOOKING_REFERENCE_PATTERN,
  getBookingBranchCode,
  getBookingLocationCodeCandidates,
} from '@/shared/shipments/booking-reference-format';
import { generateBookingReference, getBookingMonthCode } from './generate';

describe('booking reference format', () => {
  test('shares an initial across branches and normalizes accented or punctuated names', () => {
    expect(getBookingBranchCode('Tamale')).toBe('T');
    expect(getBookingBranchCode('Techiman')).toBe('T');
    expect(getBookingBranchCode(' 12 Àccra')).toBe('A');
    expect(getBookingBranchCode('123')).toBeNull();
  });

  test('prioritizes word initials, then distinct letters from the location name', () => {
    expect(getBookingLocationCodeCandidates('Circle Kumasi Office').slice(0, 2)).toEqual([
      'CK',
      'CO',
    ]);
    expect(getBookingLocationCodeCandidates('VIP Bus Terminal').slice(0, 2)).toEqual(['VB', 'VT']);
    expect(getBookingLocationCodeCandidates('Asafo')).toEqual(['AS', 'AA', 'AF', 'AO']);
    expect(getBookingLocationCodeCandidates('Mbrom')).toEqual(['MB', 'MR', 'MO', 'MM']);
  });

  test('assigns twelve distinct month codes and moves across Accra midnight', () => {
    const months = Array.from({ length: 12 }, (_, month) =>
      getBookingMonthCode(new Date(Date.UTC(2026, month, 15))),
    );
    expect(months.join('')).toBe('123456789OND');
    expect(getBookingMonthCode(new Date('2026-12-31T23:59:59.999Z'))).toBe('D');
    expect(getBookingMonthCode(new Date('2027-01-01T00:00:00.000Z'))).toBe('1');
  });

  test('issues a fixed-length code and accepts the entire five-digit range', () => {
    const code = generateBookingReference('KAJ', new Date('2026-12-02T08:00:00Z'));
    expect(code).toHaveLength(10);
    expect(code).toMatch(/^KAJD[0-9]{5}[A-Z]$/);
    expect(BOOKING_REFERENCE_PATTERN.test('KAJD00000B')).toBe(true);
    expect(BOOKING_REFERENCE_PATTERN.test('KAJD99999Z')).toBe(true);
    expect(() => generateBookingReference('K', new Date())).toThrow('Invalid booking prefix');
  });
});
