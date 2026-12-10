import { useEffect, useRef, type PointerEvent } from 'react';
import type { ImageTransform } from './use-image-transform';

type Drag = { pointer: number; x: number; y: number; startX: number; startY: number };

/** Drag to pan a zoomed image, Ctrl/⌘ + wheel to zoom, wheel to pan, double-click to zoom. */
export function useImageGestures(view: ImageTransform) {
  const drag = useRef<Drag | null>(null);
  useImageWheel(view);
  const end = () => {
    drag.current = null;
  };
  return {
    onPointerDown: (event: PointerEvent<HTMLDivElement>) => {
      if (!view.canPan || event.button !== 0) return;
      drag.current = {
        pointer: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        startX: view.position.x,
        startY: view.position.y,
      };
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    onPointerMove: (event: PointerEvent<HTMLDivElement>) => {
      const start = drag.current;
      if (start?.pointer === event.pointerId)
        view.move({
          x: start.startX + event.clientX - start.x,
          y: start.startY + event.clientY - start.y,
        });
    },
    onPointerUp: end,
    onPointerCancel: end,
    onLostPointerCapture: end,
    onDoubleClick: () => (view.isFit ? view.actual() : view.reset()),
  };
}

function useImageWheel(view: ImageTransform) {
  useEffect(() => {
    const node = view.stage.current;
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      if (event.ctrlKey || event.metaKey) {
        if (event.deltaY < 0) view.zoomIn();
        else if (event.deltaY > 0) view.zoomOut();
      } else if (view.canPan)
        view.move({ x: view.position.x - event.deltaX, y: view.position.y - event.deltaY });
    };
    node?.addEventListener('wheel', wheel, { passive: false });
    return () => node?.removeEventListener('wheel', wheel);
  });
}
