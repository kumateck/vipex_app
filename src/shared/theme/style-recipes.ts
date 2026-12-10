import type { AppearanceStyle } from '@/stores/appearance-store';

/**
 * Style recipes are about 200 kB of CSS each, so only the active one is loaded.
 * `vipex` is layered on top of `mira` and must load after it.
 */
const RECIPE_LOADERS: Record<Exclude<AppearanceStyle, 'vipex'>, () => Promise<unknown>> = {
  vega: () => import('./recipes/style-vega.css'),
  nova: () => import('./recipes/style-nova.css'),
  maia: () => import('./recipes/style-maia.css'),
  lyra: () => import('./recipes/style-lyra.css'),
  mira: () => import('./recipes/style-mira.css'),
};

const pending = new Map<AppearanceStyle, Promise<void>>();

function loadOnce(style: AppearanceStyle, load: () => Promise<unknown>): Promise<void> {
  const existing = pending.get(style);
  if (existing) return existing;

  const promise = load()
    .then(() => undefined)
    .catch((error: unknown) => {
      pending.delete(style);
      throw error;
    });
  pending.set(style, promise);
  return promise;
}

export function loadStyleRecipe(style: AppearanceStyle): Promise<void> {
  if (style === 'vipex') {
    return loadOnce('vipex', () =>
      loadStyleRecipe('mira').then(() => import('./recipes/style-vipex.css')),
    );
  }
  return loadOnce(style, RECIPE_LOADERS[style]);
}

/** Used by the appearance settings page, which previews every style. */
export function loadAllStyleRecipes(): Promise<void> {
  const styles = [...Object.keys(RECIPE_LOADERS), 'vipex'] as AppearanceStyle[];
  return Promise.all(styles.map(loadStyleRecipe)).then(() => undefined);
}

/** Body classes for a style. `vipex` needs the Mira base classes too. */
export function getStyleClassNames(style: AppearanceStyle): string[] {
  return style === 'vipex' ? ['style-mira', 'style-vipex'] : [`style-${style}`];
}

export const ALL_STYLE_CLASS_NAMES = [
  'style-vega',
  'style-nova',
  'style-maia',
  'style-lyra',
  'style-mira',
  'style-vipex',
] as const;
