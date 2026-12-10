import { createContext, useContext, useEffect } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useAppearanceStore } from '@/stores/appearance-store';
import { buildAppearanceCssVars } from '@/features/appearance/shadcn-appearance';
import {
  applyCssVars,
  applyInterface,
  applyResolvedMode,
  applyStyleClasses,
  applyTypography,
  loadStyleRecipe,
} from '@/shared/theme';

type ThemeProviderProps = {
  children: React.ReactNode;
};

type AppearanceStoreState = ReturnType<typeof useAppearanceStore.getState>;
type ThemeProviderState = Omit<AppearanceStoreState, 'reset'>;

const ThemeProviderContext = createContext<ThemeProviderState | undefined>(undefined);

function selectProviderState(state: AppearanceStoreState): ThemeProviderState {
  const { reset: _reset, ...rest } = state;
  return rest;
}

export function ThemeProvider({ children }: ThemeProviderProps) {
  const appearance = useAppearanceStore(useShallow(selectProviderState));
  const { theme, style, baseColor, themeColor, chartColor, radius, font, heading } = appearance;
  const { density, reduceMotion, uiFontSize, headerFontSize } = appearance;

  useEffect(() => {
    const root = window.document.documentElement;
    const media = window.matchMedia('(prefers-color-scheme: dark)');

    const apply = () => {
      const resolved = theme === 'system' ? (media.matches ? 'dark' : 'light') : theme;
      applyResolvedMode(root, resolved);

      const { lightVars, darkVars, effectiveRadius } = buildAppearanceCssVars({
        style,
        baseColor,
        themeColor,
        chartColor,
        radius,
      });
      applyCssVars(root, resolved === 'dark' ? darkVars : lightVars);
      applyTypography(root, font, heading);

      root.setAttribute('data-style', style);
      root.setAttribute('data-base-color', baseColor);
      root.setAttribute('data-theme-color', themeColor);
      root.setAttribute('data-chart-color', chartColor);
      root.setAttribute('data-radius', effectiveRadius);
      root.setAttribute('data-font', font);
      root.setAttribute('data-heading', heading);
    };

    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [baseColor, chartColor, font, heading, radius, style, theme, themeColor]);

  useEffect(() => {
    applyInterface(
      window.document.documentElement,
      density,
      reduceMotion,
      uiFontSize,
      headerFontSize,
    );
  }, [density, reduceMotion, uiFontSize, headerFontSize]);

  useEffect(() => {
    let cancelled = false;
    // Swap the body class only once the recipe CSS is present, so the page never
    // renders with a style class that has no rules behind it.
    loadStyleRecipe(style)
      .catch((error: unknown) => console.error('Failed to load style recipe', style, error))
      .finally(() => {
        if (!cancelled) applyStyleClasses(window.document.body, style);
      });
    return () => {
      cancelled = true;
    };
  }, [style]);

  // `useShallow` keeps `appearance` referentially stable until a setting changes.
  return (
    <ThemeProviderContext.Provider value={appearance}>{children}</ThemeProviderContext.Provider>
  );
}

export const useTheme = () => {
  const context = useContext(ThemeProviderContext);

  if (context === undefined) throw new Error('useTheme must be used within a ThemeProvider');

  return context;
};
