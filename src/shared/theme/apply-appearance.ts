import type { AppearanceStyle, FontPreset, HeadingPreset } from '@/stores/appearance-store';
import { createTypographyTokens } from './typography-tokens';
import { createInterfaceTokens, type DensityPreset } from './interface-tokens';
import { ALL_STYLE_CLASS_NAMES, getStyleClassNames } from './style-recipes';

const FONT_STACKS: Record<FontPreset, string> = {
  geist: "'Geist', 'Inter Variable', 'Manrope Variable', ui-sans-serif, system-ui, sans-serif",
  inter: "'Inter Variable', 'Geist', 'Manrope Variable', ui-sans-serif, system-ui, sans-serif",
  manrope: "'Manrope Variable', 'Inter Variable', 'Geist', ui-sans-serif, system-ui, sans-serif",
  system: 'ui-sans-serif, system-ui, -apple-system, sans-serif',
};

const HEADING_STACKS: Record<HeadingPreset, string> = {
  geist: "'Geist', 'Inter Variable', ui-sans-serif, system-ui, sans-serif",
  manrope: "'Manrope Variable', 'Inter Variable', ui-sans-serif, system-ui, sans-serif",
  serif: "'Iowan Old Style', 'Palatino', 'Times New Roman', serif",
  system: 'ui-sans-serif, system-ui, -apple-system, sans-serif',
};

export function applyResolvedMode(root: HTMLElement, mode: 'light' | 'dark') {
  root.classList.remove('light', 'dark');
  root.classList.add(mode);
}

export function applyCssVars(root: HTMLElement, vars: Record<string, string>) {
  for (const [key, value] of Object.entries(vars)) {
    root.style.setProperty(key.startsWith('--') ? key : `--${key}`, value);
  }
}

export function applyTypography(root: HTMLElement, font: FontPreset, heading: HeadingPreset) {
  root.style.setProperty('--font-sans', FONT_STACKS[font]);
  root.style.setProperty('--font-heading', HEADING_STACKS[heading]);
}

export function applyInterface(
  root: HTMLElement,
  density: DensityPreset,
  reduceMotion: boolean,
  uiFontSize: number,
  headerFontSize: number,
) {
  applyCssVars(root, {
    ...createInterfaceTokens(density),
    ...createTypographyTokens(uiFontSize, headerFontSize),
  });
  root.setAttribute('data-density', density);
  root.setAttribute('data-motion', reduceMotion ? 'reduce' : 'full');
}

export function applyStyleClasses(body: HTMLElement, style: AppearanceStyle) {
  body.classList.remove(...ALL_STYLE_CLASS_NAMES);
  body.classList.add(...getStyleClassNames(style));
}
