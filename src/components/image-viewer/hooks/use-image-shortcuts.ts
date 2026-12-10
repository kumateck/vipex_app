import { useEffect, type RefObject } from 'react';
import type { ImageNavigation } from '../types';
import type { ImageTransform } from './use-image-transform';

const PAN_STEP = 80;

function shortcut(
  key: string,
  view: ImageTransform,
  navigation: ImageNavigation | undefined,
  toggleFull: () => void,
) {
  if (key === 'ArrowLeft') return navigation?.previous;
  if (key === 'ArrowRight') return navigation?.next;
  if (key.toLowerCase() === 'f') return toggleFull;
  if (!view.loaded) return undefined;
  if (key === '+' || key === '=') return view.zoomIn;
  if (key === '-' || key === '_') return view.zoomOut;
  if (key === '0') return view.reset;
  if (key === '1') return view.actual;
  if (key.toLowerCase() === 'r') return view.rotate;
  return undefined;
}

/** ← → previous/next, + − 0 1 zoom, R rotate, F full screen, Shift + arrows pan. */
export function useImageShortcuts(
  surface: RefObject<HTMLDivElement | null>,
  view: ImageTransform,
  navigation: ImageNavigation | undefined,
  toggleFull: () => void,
) {
  useEffect(() => {
    const node = surface.current;
    const onKey = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.target instanceof HTMLInputElement) return;
      if (event.shiftKey && event.key.startsWith('Arrow') && view.canPan) {
        event.preventDefault();
        const dx =
          event.key === 'ArrowLeft' ? PAN_STEP : event.key === 'ArrowRight' ? -PAN_STEP : 0;
        const dy = event.key === 'ArrowUp' ? PAN_STEP : event.key === 'ArrowDown' ? -PAN_STEP : 0;
        view.move({ x: view.position.x + dx, y: view.position.y + dy });
        return;
      }
      const action = shortcut(event.key, view, navigation, toggleFull);
      if (!action) return;
      event.preventDefault();
      event.stopPropagation();
      action();
    };
    node?.addEventListener('keydown', onKey);
    return () => node?.removeEventListener('keydown', onKey);
  });
}
