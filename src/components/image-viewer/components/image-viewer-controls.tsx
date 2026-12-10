import { ChevronLeft, ChevronRight, RotateCw, Scan, ZoomIn, ZoomOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { ImageTransform } from '../hooks/use-image-transform';
import type { ImageNavigation } from '../types';
import { MAX_ZOOM, MIN_ZOOM } from '../utils/image-transform';

/** Footer: position, zoom out / percentage (actual size) / zoom in, fit and rotate. */
export function ImageViewerControls({
  view,
  navigation,
}: {
  view: ImageTransform;
  navigation?: ImageNavigation;
}) {
  return (
    <footer className="flex min-h-16 items-center justify-center gap-4 px-6 py-3 lg:justify-between">
      <span className="text-muted-foreground text-xs lg:flex-1" aria-live="polite">
        {navigation ? `${navigation.position} of ${navigation.total}` : 'Image preview'}
      </span>
      <div
        role="group"
        aria-label="Image controls"
        className="border-border flex items-center gap-1 rounded-lg border px-2 py-1"
      >
        <Button
          variant="ghost"
          size="icon"
          aria-label="Zoom out (−)"
          disabled={!view.loaded || view.scale <= MIN_ZOOM}
          onClick={view.zoomOut}
        >
          <ZoomOut className="size-4" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="min-w-14 tabular-nums"
          aria-label="Actual size (1)"
          disabled={!view.loaded}
          onClick={view.actual}
        >
          {Math.round(view.scale * 100)}%
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Zoom in (+)"
          disabled={!view.loaded || view.scale >= MAX_ZOOM}
          onClick={view.zoomIn}
        >
          <ZoomIn className="size-4" />
        </Button>
        <span aria-hidden="true" className="bg-border mx-1 h-5 w-px" />
        <Button
          variant="ghost"
          size="icon"
          aria-label="Fit to window (0)"
          aria-pressed={view.isFit}
          disabled={!view.loaded}
          onClick={view.reset}
          className="aria-pressed:bg-accent"
        >
          <Scan className="size-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Rotate clockwise (R)"
          disabled={!view.loaded}
          onClick={view.rotate}
        >
          <RotateCw className="size-4" />
        </Button>
      </div>
      <span className="text-muted-foreground hidden flex-1 text-right text-xs lg:block">
        Double-click to zoom · Esc to close
      </span>
    </footer>
  );
}

/** Previous and next buttons over the image (← and → also work). */
export function ImageNavigationButtons({ navigation }: { navigation: ImageNavigation }) {
  const base = 'bg-accent/90 absolute top-1/2 -translate-y-1/2 rounded-full';
  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        className={`${base} left-4`}
        aria-label="Previous image (←)"
        disabled={!navigation.previous}
        onClick={navigation.previous}
      >
        <ChevronLeft className="size-5" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className={`${base} right-4`}
        aria-label="Next image (→)"
        disabled={!navigation.next}
        onClick={navigation.next}
      >
        <ChevronRight className="size-5" />
      </Button>
    </>
  );
}
