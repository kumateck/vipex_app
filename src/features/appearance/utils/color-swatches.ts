import { SHADCN_THEMES } from '../shadcn-themes';

const FALLBACK_SWATCH = 'oklch(0.65 0 0)';

// Base palettes (neutral, stone, ...) have a near-black primary that disappears on a dark
// trigger, so they use their mid-grey muted foreground, which still shows the tint.
const SWATCH_BY_NAME = new Map<string, string>(
  SHADCN_THEMES.map((theme) => {
    const light = theme.cssVars?.light as Record<string, string | undefined> | undefined;
    return [theme.name as string, light?.['muted-foreground'] ?? light?.primary ?? FALLBACK_SWATCH];
  }),
);

/** The swatch colour shown next to a base, theme or chart colour option. */
export function swatchFor(name: string): string {
  return SWATCH_BY_NAME.get(name) ?? FALLBACK_SWATCH;
}
