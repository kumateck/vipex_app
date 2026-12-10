import { useEffect, type RefObject } from 'react';
import type { Dimensions } from '../utils/image-transform';

/** Reports the stage size whenever it changes (window resize, info panel, full screen). */
export function useImageViewport(
  stage: RefObject<HTMLDivElement | null>,
  setViewport: (value: Dimensions) => void,
) {
  useEffect(() => {
    const node = stage.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setViewport({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [stage, setViewport]);
}
