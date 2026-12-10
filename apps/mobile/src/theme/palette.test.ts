import { describe, expect, it } from 'bun:test';
import { contrastRatio } from './contrast';
import { darkPalette, lightPalette } from './palette';

const palettes = { light: lightPalette, dark: darkPalette };

describe('mobile v2 palette contrast', () => {
  for (const [name, p] of Object.entries(palettes)) {
    it(`${name}: body and muted text are readable on every surface`, () => {
      for (const surface of [p.bg, p.card, p.cardMuted]) {
        expect(contrastRatio(p.text, surface)).toBeGreaterThanOrEqual(7);
        expect(contrastRatio(p.textSubtle, surface)).toBeGreaterThanOrEqual(4.5);
      }
    });

    it(`${name}: text on primary and primary as text meet 4.5:1`, () => {
      expect(contrastRatio(p.primaryText, p.primary)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(p.primary, p.bg)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(p.primary, p.card)).toBeGreaterThanOrEqual(4.5);
    });

    it(`${name}: status colours are readable on their surfaces and the canvas`, () => {
      const pairs: [string, string][] = [
        [p.success, p.successSurface],
        [p.warning, p.warningSurface],
        [p.danger, p.dangerSurface],
        [p.info, p.infoSurface],
      ];
      for (const [fg, bg] of pairs) expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(4.5);
      for (const fg of [p.success, p.warning, p.danger, p.info]) {
        expect(contrastRatio(fg, p.card)).toBeGreaterThanOrEqual(4.5);
      }
    });
  }
});
