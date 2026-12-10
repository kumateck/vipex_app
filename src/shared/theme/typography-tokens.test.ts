import { describe, expect, it } from 'bun:test';
import {
  clampFontSize,
  createTypographyTokens,
  HEADER_FONT_SIZE,
  UI_FONT_SIZE,
} from './typography-tokens';

describe('typography tokens', () => {
  it('defaults to 12 px body and 14 px headers', () => {
    expect(UI_FONT_SIZE.default).toBe(12);
    expect(HEADER_FONT_SIZE.default).toBe(14);
    expect(createTypographyTokens(12, 14)).toEqual({
      '--ui-font-size': '12px',
      '--ui-line-height': '18px',
      '--heading-font-size': '14px',
      '--heading-line-height': '20px',
    });
  });

  it('rounds and clamps to the allowed range', () => {
    expect(clampFontSize(15.6, UI_FONT_SIZE)).toBe(16);
    expect(clampFontSize(4, UI_FONT_SIZE)).toBe(12);
    expect(clampFontSize(99, HEADER_FONT_SIZE)).toBe(24);
  });

  it('falls back to the default for invalid values', () => {
    expect(clampFontSize('16', UI_FONT_SIZE)).toBe(12);
    expect(clampFontSize(Number.NaN, HEADER_FONT_SIZE)).toBe(14);
    expect(clampFontSize(undefined, HEADER_FONT_SIZE)).toBe(14);
  });
});
