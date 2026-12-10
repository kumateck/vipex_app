export type DensityPreset = 'compact' | 'comfortable';

export const DENSITY_PRESETS: readonly DensityPreset[] = ['compact', 'comfortable'];

/**
 * Runtime interface tokens (control sizes, table spacing, padding). Font sizes are separate
 * settings (typography-tokens.ts), as in ORYX.
 * Compact matches the defaults in tokens.css; comfortable is about 15% larger.
 */
export function createInterfaceTokens(density: DensityPreset): Record<string, string> {
  const compact = density === 'compact';

  return {
    '--density-scale': compact ? '1' : '1.15',
    '--control-height': compact ? '1.875rem' : '2.25rem',
    '--control-height-sm': compact ? '1.625rem' : '2rem',
    '--control-height-xs': compact ? '1.375rem' : '1.625rem',
    '--control-height-lg': compact ? '2.25rem' : '2.625rem',
    '--table-head-height': compact ? '2.125rem' : '2.5rem',
    '--table-cell-x': compact ? '0.625rem' : '0.75rem',
    '--table-cell-y': compact ? '0.375rem' : '0.625rem',
    '--card-padding': compact ? '1rem' : '1.25rem',
    '--layout-gap': compact ? '0.75rem' : '1rem',
    '--page-padding': compact ? '1rem' : '1.5rem',
  };
}
