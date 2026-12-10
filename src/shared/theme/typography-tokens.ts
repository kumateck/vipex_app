/** Body (UI) font size limits and default, in px. Matches ORYX. */
export const UI_FONT_SIZE = { min: 12, max: 20, default: 12 } as const;
/** Header (titles) font size limits and default, in px. Matches ORYX. */
export const HEADER_FONT_SIZE = { min: 12, max: 24, default: 14 } as const;

type Range = { min: number; max: number; default: number };

/** Rounds to a whole pixel and clamps to the range; anything non-numeric gives the default. */
export function clampFontSize(value: unknown, range: Range): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return range.default;
  return Math.min(range.max, Math.max(range.min, Math.round(value)));
}

/**
 * Typography tokens. `--ui-font-size` drives `text-ui`; the VIPEX style also maps Tailwind's
 * `text-xs` / `text-sm` / `text-base` to it and titles to `--heading-font-size`.
 */
export function createTypographyTokens(uiFontSize: number, headerFontSize: number) {
  const body = clampFontSize(uiFontSize, UI_FONT_SIZE);
  const header = clampFontSize(headerFontSize, HEADER_FONT_SIZE);
  return {
    '--ui-font-size': `${body}px`,
    '--ui-line-height': `${Math.ceil(body * 1.5)}px`,
    '--heading-font-size': `${header}px`,
    '--heading-line-height': `${Math.ceil(header * 1.4)}px`,
  } satisfies Record<string, string>;
}
