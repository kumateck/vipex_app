import { useImageGestures } from '../hooks/use-image-gestures';
import type { ImageTransform } from '../hooks/use-image-transform';
import { useImageViewport } from '../hooks/use-image-viewport';

type Props = {
  name: string;
  url: string;
  view: ImageTransform;
  onError?: () => void;
};

/** The image stage: pointer capture keeps a drag inside the viewer while panning. */
export function ImageCanvas({ name, url, view, onError }: Props) {
  const gestures = useImageGestures(view);
  useImageViewport(view.stage, view.measure);
  return (
    <div
      ref={view.stage}
      role="application"
      aria-label="Image. Shift and the arrow keys pan a zoomed image."
      data-pannable={view.canPan}
      className="absolute inset-x-4 inset-y-4 grid touch-none place-items-center overflow-hidden select-none data-[pannable=true]:cursor-grab data-[pannable=true]:active:cursor-grabbing sm:inset-x-16"
      {...gestures}
    >
      {!view.loaded ? (
        <span role="status" className="text-muted-foreground text-sm">
          Loading image…
        </span>
      ) : null}
      <img
        src={url}
        alt={name}
        draggable={false}
        onError={onError}
        onLoad={(event) =>
          view.load({
            width: event.currentTarget.naturalWidth,
            height: event.currentTarget.naturalHeight,
          })
        }
        className="pointer-events-none absolute top-1/2 left-1/2 max-h-none max-w-none"
        style={{
          width: view.image.width || undefined,
          height: view.image.height || undefined,
          visibility: view.loaded ? 'visible' : 'hidden',
          transform: `translate(-50%, -50%) translate(${view.position.x}px, ${view.position.y}px) rotate(${view.rotation}deg) scale(${view.scale})`,
        }}
      />
    </div>
  );
}
