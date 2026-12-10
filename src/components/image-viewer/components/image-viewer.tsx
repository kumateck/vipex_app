import { useRef, useState, type ReactNode } from 'react';
import { Download, Info, Maximize, Minimize, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { useImageFullscreen } from '../hooks/use-image-fullscreen';
import { useImageShortcuts } from '../hooks/use-image-shortcuts';
import { useImageTransform } from '../hooks/use-image-transform';
import type { ImageDetail, ImageNavigation } from '../types';
import { ImageCanvas } from './image-canvas';
import { ImageInformation } from './image-information';
import { ImageNavigationButtons, ImageViewerControls } from './image-viewer-controls';

export type ImageViewerProps = {
  name: string;
  url: string;
  open: boolean;
  onClose: () => void;
  navigation?: ImageNavigation;
  details?: ImageDetail[];
  /** Extra header actions (share, forward…). Download is built in. */
  tools?: ReactNode;
};

/** Full-window image preview with zoom, pan, rotate, full screen, information and paging. */
export function ImageViewer(props: ImageViewerProps) {
  const surface = useRef<HTMLDivElement>(null);
  const fullscreen = useImageFullscreen(surface);
  const [info, setInfo] = useState(false);
  return (
    <Dialog open={props.open} onOpenChange={(open) => (open ? undefined : props.onClose())}>
      <DialogContent
        showCloseButton={false}
        className="bg-background text-foreground flex h-[100dvh] max-h-none w-screen max-w-none flex-col gap-0 rounded-none border-0 p-0 sm:max-w-none"
      >
        <DialogTitle className="sr-only">{`Image preview: ${props.name}`}</DialogTitle>
        <DialogDescription className="sr-only">
          Zoom with plus and minus, rotate with R, and use the arrow keys to move between images.
        </DialogDescription>
        <div
          ref={surface}
          tabIndex={-1}
          className="bg-background flex min-h-0 flex-1 flex-col outline-none"
        >
          <header className="flex min-h-16 items-center gap-2 px-4 py-3 sm:px-5">
            <Button variant="ghost" size="icon" aria-label="Close preview" onClick={props.onClose}>
              <X className="size-5" />
            </Button>
            <strong className="min-w-0 flex-1 truncate text-sm font-semibold">{props.name}</strong>
            {props.tools}
            <Button variant="ghost" size="icon" asChild>
              <a href={props.url} download={props.name} aria-label="Download image">
                <Download className="size-4" />
              </a>
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label={fullscreen.full ? 'Exit full screen (F)' : 'Full screen (F)'}
              onClick={fullscreen.toggleFull}
            >
              {fullscreen.full ? <Minimize className="size-4" /> : <Maximize className="size-4" />}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Image information"
              aria-pressed={info}
              className="aria-pressed:bg-accent"
              onClick={() => setInfo((value) => !value)}
            >
              <Info className="size-4" />
            </Button>
          </header>
          {fullscreen.error ? (
            <p role="alert" className="px-6 py-1 text-xs">
              {fullscreen.error}
            </p>
          ) : null}
          <ImageViewerBody
            key={props.url}
            {...props}
            surface={surface}
            info={info}
            toggleFull={fullscreen.toggleFull}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Keyed by URL so zoom and rotation start fresh for every image. */
function ImageViewerBody(
  props: ImageViewerProps & {
    surface: React.RefObject<HTMLDivElement | null>;
    info: boolean;
    toggleFull: () => void;
  },
) {
  const view = useImageTransform();
  const [failed, setFailed] = useState(false);
  useImageShortcuts(props.surface, view, props.navigation, props.toggleFull);
  return (
    <>
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <div className="relative min-w-0 flex-1">
          {failed ? (
            <p
              role="alert"
              className="text-muted-foreground grid h-full place-items-center text-sm"
            >
              This image could not be loaded.
            </p>
          ) : (
            <ImageCanvas
              name={props.name}
              url={props.url}
              view={view}
              onError={() => setFailed(true)}
            />
          )}
          {props.navigation ? <ImageNavigationButtons navigation={props.navigation} /> : null}
        </div>
        {props.info ? (
          <ImageInformation name={props.name} view={view} details={props.details} />
        ) : null}
      </div>
      <ImageViewerControls view={view} navigation={props.navigation} />
    </>
  );
}
