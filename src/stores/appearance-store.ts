import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { APPEARANCE_STORAGE_KEY } from '@/features/appearance/config';
import type { DensityPreset } from '@/shared/theme/interface-tokens';
import { clampFontSize, HEADER_FONT_SIZE, UI_FONT_SIZE } from '@/shared/theme/typography-tokens';
import {
  DEFAULT_APPEARANCE,
  migrateAppearance,
  normalizeAppearance,
  type PersistedAppearance,
} from './appearance-normalize';

export type { DensityPreset } from '@/shared/theme/interface-tokens';
export type ThemeMode = 'dark' | 'light' | 'system';
export type AppearanceStyle = 'vipex' | 'vega' | 'nova' | 'maia' | 'lyra' | 'mira';
export type BaseColor = 'neutral' | 'stone' | 'zinc' | 'mauve' | 'olive' | 'mist' | 'taupe';
export type ThemeColor =
  | 'amber'
  | 'blue'
  | 'cyan'
  | 'emerald'
  | 'fuchsia'
  | 'green'
  | 'indigo'
  | 'lime'
  | 'orange'
  | 'pink'
  | 'purple'
  | 'red'
  | 'rose'
  | 'sky'
  | 'teal'
  | 'violet'
  | 'yellow';
export type ChartColor = ThemeColor;
export type RadiusPreset = 'default' | 'none' | 'small' | 'medium' | 'large';
export type FontPreset = 'geist' | 'inter' | 'system' | 'manrope';
export type HeadingPreset = 'geist' | 'manrope' | 'serif' | 'system';
/** `classic`: shadcn sidebar. `workspace`: ORYX-style header, icon rail and module panel. */
export type NavigationLayout = 'classic' | 'workspace';

export interface AppearanceSettings {
  theme: ThemeMode;
  style: AppearanceStyle;
  baseColor: BaseColor;
  themeColor: ThemeColor;
  chartColor: ChartColor;
  radius: RadiusPreset;
  font: FontPreset;
  heading: HeadingPreset;
  density: DensityPreset;
  reduceMotion: boolean;
  navigationLayout: NavigationLayout;
  /** Body text size in px (VIPEX style). */
  uiFontSize: number;
  /** Title text size in px (VIPEX style). */
  headerFontSize: number;
}

interface AppearanceState extends AppearanceSettings {
  setTheme: (theme: ThemeMode) => void;
  setStyle: (style: AppearanceStyle) => void;
  setBaseColor: (baseColor: BaseColor) => void;
  setThemeColor: (themeColor: ThemeColor) => void;
  setChartColor: (chartColor: ChartColor) => void;
  setRadius: (radius: RadiusPreset) => void;
  setFont: (font: FontPreset) => void;
  setHeading: (heading: HeadingPreset) => void;
  setDensity: (density: DensityPreset) => void;
  setReduceMotion: (reduceMotion: boolean) => void;
  setNavigationLayout: (navigationLayout: NavigationLayout) => void;
  setUiFontSize: (uiFontSize: number) => void;
  setHeaderFontSize: (headerFontSize: number) => void;
  reset: () => void;
}

export const useAppearanceStore = create<AppearanceState>()(
  persist(
    (set) => ({
      ...DEFAULT_APPEARANCE,
      setTheme: (theme) => set({ theme }),
      setStyle: (style) => set({ style }),
      setBaseColor: (baseColor) => set({ baseColor }),
      setThemeColor: (themeColor) => set({ themeColor }),
      setChartColor: (chartColor) => set({ chartColor }),
      setRadius: (radius) => set({ radius }),
      setFont: (font) => set({ font }),
      setHeading: (heading) => set({ heading }),
      setDensity: (density) => set({ density }),
      setReduceMotion: (reduceMotion) => set({ reduceMotion }),
      setNavigationLayout: (navigationLayout) => set({ navigationLayout }),
      setUiFontSize: (uiFontSize) => set({ uiFontSize: clampFontSize(uiFontSize, UI_FONT_SIZE) }),
      setHeaderFontSize: (headerFontSize) =>
        set({ headerFontSize: clampFontSize(headerFontSize, HEADER_FONT_SIZE) }),
      reset: () => set(DEFAULT_APPEARANCE),
    }),
    {
      name: APPEARANCE_STORAGE_KEY,
      version: 3,
      migrate: (persistedState, version) => migrateAppearance(persistedState, version),
      merge: (persistedState, currentState) => ({
        ...currentState,
        ...normalizeAppearance((persistedState as PersistedAppearance | null) ?? {}),
      }),
    },
  ),
);
