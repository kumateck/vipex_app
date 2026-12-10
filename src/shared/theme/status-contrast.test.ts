import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const CSS = readFileSync(join(import.meta.dir, 'tokens.css'), 'utf8');
const STATUSES = ['success', 'warning', 'danger', 'info', 'neutral', 'accent'] as const;

type Oklch = [number, number, number];

function block(selector: string): string {
  const start = CSS.indexOf(`${selector} {`);
  return CSS.slice(start, CSS.indexOf('\n}', start));
}

function token(css: string, name: string): Oklch {
  const match = new RegExp(`--${name}: oklch\\(([\\d.]+) ([\\d.]+) ([\\d.]+)\\)`).exec(css);
  if (!match) throw new Error(`missing --${name}`);
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

// OKLCH -> linear sRGB -> WCAG relative luminance.
function luminance([l, c, h]: Oklch): number {
  const a = c * Math.cos((h * Math.PI) / 180);
  const b = c * Math.sin((h * Math.PI) / 180);
  const L = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const M = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const S = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const clamp = (v: number) => Math.min(1, Math.max(0, v));
  const r = clamp(4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S);
  const g = clamp(-1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S);
  const bl = clamp(-0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S);
  return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
}

function contrast(a: Oklch, b: Oklch): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

const WHITE: Oklch = [1, 0, 0];
const DARK_CARD: Oklch = [0.205, 0, 0];

describe('status token contrast (WCAG AA, 4.5:1)', () => {
  const light = block(':root');
  const dark = block('.dark');

  for (const status of STATUSES) {
    it(`${status} text is readable on its surface and on cards`, () => {
      const lightText = token(light, `status-${status}`);
      expect(contrast(lightText, token(light, `status-${status}-surface`))).toBeGreaterThanOrEqual(
        4.5,
      );
      expect(contrast(lightText, WHITE)).toBeGreaterThanOrEqual(4.5);
      const darkText = token(dark, `status-${status}`);
      expect(contrast(darkText, token(dark, `status-${status}-surface`))).toBeGreaterThanOrEqual(
        4.5,
      );
      expect(contrast(darkText, DARK_CARD)).toBeGreaterThanOrEqual(4.5);
    });
  }

  it('white text is readable on every solid fill except warning (dots only)', () => {
    for (const status of STATUSES.filter((s) => s !== 'warning')) {
      expect(contrast(WHITE, token(light, `status-${status}-solid`))).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('warning solid carries its own dark text (the CS call-sender badge)', () => {
    const solid = token(light, 'status-warning-solid');
    expect(contrast(token(light, 'status-on-warning-solid'), solid)).toBeGreaterThanOrEqual(4.5);
  });
});

describe('keyboard focus colour (WCAG 2.2, 1.4.11: 3:1)', () => {
  // --focus mixes 70% foreground into the background in OKLCH; for the neutral bases that is
  // linear in lightness. Checked at the light and dark extremes of the shipped base colours.
  const mix = (fg: number, bg: number): Oklch => [bg + (fg - bg) * 0.7, 0, 0];
  it('stands out from the background in light and dark mode', () => {
    expect(contrast(mix(0.145, 1), [1, 0, 0])).toBeGreaterThanOrEqual(3);
    expect(contrast(mix(0.985, 0.145), [0.145, 0, 0])).toBeGreaterThanOrEqual(3);
    expect(contrast(mix(0.985, 0.205), DARK_CARD)).toBeGreaterThanOrEqual(3);
  });
});
