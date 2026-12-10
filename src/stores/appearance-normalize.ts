import { DENSITY_PRESETS } from '@/shared/theme/interface-tokens';
import { clampFontSize, HEADER_FONT_SIZE, UI_FONT_SIZE } from '@/shared/theme/typography-tokens';
import type {
  AppearanceSettings,
  AppearanceStyle,
  BaseColor,
  FontPreset,
  HeadingPreset,
  NavigationLayout,
  RadiusPreset,
  ThemeColor,
  ThemeMode,
} from './appearance-store';

type LegacyShapePreset = 'rounded' | 'comfortable' | 'compact';
export type PersistedAppearance = Partial<AppearanceSettings> & { shape?: LegacyShapePreset };

export const DEFAULT_APPEARANCE: AppearanceSettings = {
  theme: 'dark',
  style: 'vipex',
  baseColor: 'neutral',
  themeColor: 'amber',
  chartColor: 'blue',
  radius: 'default',
  font: 'geist',
  heading: 'geist',
  density: 'compact',
  reduceMotion: false,
  navigationLayout: 'classic',
  uiFontSize: UI_FONT_SIZE.default,
  headerFontSize: HEADER_FONT_SIZE.default,
};

const THEME_MODES: readonly ThemeMode[] = ['dark', 'light', 'system'];
const APPEARANCE_STYLES: readonly AppearanceStyle[] = [
  'vipex',
  'vega',
  'nova',
  'maia',
  'lyra',
  'mira',
];
const BASE_COLORS: readonly BaseColor[] = [
  'neutral',
  'stone',
  'zinc',
  'mauve',
  'olive',
  'mist',
  'taupe',
];
const COLOR_OPTIONS: readonly ThemeColor[] = [
  'amber',
  'blue',
  'cyan',
  'emerald',
  'fuchsia',
  'green',
  'indigo',
  'lime',
  'orange',
  'pink',
  'purple',
  'red',
  'rose',
  'sky',
  'teal',
  'violet',
  'yellow',
];
const RADIUS_PRESETS: readonly RadiusPreset[] = ['default', 'none', 'small', 'medium', 'large'];
const FONT_PRESETS: readonly FontPreset[] = ['geist', 'inter', 'system', 'manrope'];
const NAVIGATION_LAYOUTS: readonly NavigationLayout[] = ['classic', 'workspace'];
const HEADING_PRESETS: readonly HeadingPreset[] = ['geist', 'manrope', 'serif', 'system'];

function toRadiusFromLegacyShape(shape: unknown): RadiusPreset {
  if (shape === 'compact') return 'small';
  if (shape === 'comfortable') return 'medium';
  if (shape === 'rounded') return 'large';
  return DEFAULT_APPEARANCE.radius;
}

function oneOf<T extends string>(value: unknown, options: readonly T[], fallback: T): T {
  return typeof value === 'string' && options.includes(value as T) ? (value as T) : fallback;
}

export function normalizeAppearance(input: PersistedAppearance = {}): AppearanceSettings {
  const fallbackRadius = input.shape
    ? toRadiusFromLegacyShape(input.shape)
    : DEFAULT_APPEARANCE.radius;

  return {
    theme: oneOf(input.theme, THEME_MODES, DEFAULT_APPEARANCE.theme),
    style: oneOf(input.style, APPEARANCE_STYLES, DEFAULT_APPEARANCE.style),
    baseColor: oneOf(input.baseColor, BASE_COLORS, DEFAULT_APPEARANCE.baseColor),
    themeColor: oneOf(input.themeColor, COLOR_OPTIONS, DEFAULT_APPEARANCE.themeColor),
    chartColor: oneOf(input.chartColor, COLOR_OPTIONS, DEFAULT_APPEARANCE.chartColor),
    radius: oneOf(input.radius, RADIUS_PRESETS, fallbackRadius),
    font: oneOf(input.font, FONT_PRESETS, DEFAULT_APPEARANCE.font),
    heading: oneOf(input.heading, HEADING_PRESETS, DEFAULT_APPEARANCE.heading),
    density: oneOf(input.density, DENSITY_PRESETS, DEFAULT_APPEARANCE.density),
    reduceMotion:
      typeof input.reduceMotion === 'boolean'
        ? input.reduceMotion
        : DEFAULT_APPEARANCE.reduceMotion,
    navigationLayout: oneOf(
      input.navigationLayout,
      NAVIGATION_LAYOUTS,
      DEFAULT_APPEARANCE.navigationLayout,
    ),
    uiFontSize: clampFontSize(input.uiFontSize, UI_FONT_SIZE),
    headerFontSize: clampFontSize(input.headerFontSize, HEADER_FONT_SIZE),
  };
}

/**
 * v3 introduced the VIPEX workspace style. Mira was the previous default, so
 * users still on Mira move to VIPEX (which is built on Mira). Users who picked
 * any other style keep it.
 */
export function migrateAppearance(persisted: unknown, version: number): AppearanceSettings {
  const state = (persisted as PersistedAppearance | null) ?? {};
  const normalized = normalizeAppearance(state);
  if (version < 3 && state.style === 'mira') {
    return { ...normalized, style: 'vipex' };
  }
  return normalized;
}
