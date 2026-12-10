import { describe, expect, test } from 'bun:test';
import { containsPattern, MAX_LIST_SEARCH_LENGTH } from './like-pattern';

describe('containsPattern', () => {
  test('returns null for blank input', () => {
    expect(containsPattern(undefined)).toBeNull();
    expect(containsPattern(null)).toBeNull();
    expect(containsPattern('   ')).toBeNull();
  });

  test('trims and wraps the term', () => {
    expect(containsPattern('  GRN-001 ')).toBe('%GRN-001%');
  });

  test('escapes LIKE wildcards and the escape character', () => {
    expect(containsPattern('50%_off\\x')).toBe('%50\\%\\_off\\\\x%');
  });

  test('caps the term length', () => {
    const long = 'a'.repeat(MAX_LIST_SEARCH_LENGTH + 50);
    expect(containsPattern(long)).toBe(`%${'a'.repeat(MAX_LIST_SEARCH_LENGTH)}%`);
  });
});
