import { AppWindow, Globe, Monitor } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { DesktopSourceGrid } from '../components/desktop-source-grid';
import { useDesktopScreenSources } from '../hooks/use-desktop-screen-sources';
import type { DesktopScreenSource } from '../utils/desktop-screen-sources';
import { availableSurfaces, isDesktopApp, type ScreenSurface } from '../utils/screen-share';

const ICONS = { monitor: Monitor, window: AppWindow, browser: Globe } as const;

/**
 * Chooses what to share. The desktop app shows screen and window previews here; browsers (and
 * older desktop builds) pick a kind and then ask in their own picker.
 */
export function CallScreenPickerDialog({
  open,
  onOpenChange,
  onPick,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPick: (surface: ScreenSurface) => void;
}) {
  const desktop = isDesktopApp();
  const sources = useDesktopScreenSources(open);
  const { state } = sources;

  const pick = (surface: ScreenSurface) => {
    onOpenChange(false);
    onPick(surface);
  };
  const chooseSource = async (source: DesktopScreenSource) => {
    try {
      await sources.choose(source);
      pick(source.kind === 'screen' ? 'monitor' : 'window');
    } catch {
      toast.error('That screen or window is no longer available. Choose another.');
      sources.retry();
    }
  };

  const previews = state.status === 'ready' || state.status === 'loading';
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={previews ? 'sm:max-w-2xl' : 'sm:max-w-md'}>
        <DialogHeader>
          <DialogTitle>Share screen</DialogTitle>
          <DialogDescription>
            {previews
              ? 'Choose a screen or window to share.'
              : desktop
                ? 'Your system will ask which screen or window to share.'
                : 'Your browser will ask which one to share.'}
          </DialogDescription>
        </DialogHeader>
        {state.status === 'loading' ? (
          <p className="text-muted-foreground text-sm" role="status">
            Loading screens and windows…
          </p>
        ) : null}
        {state.status === 'ready' ? (
          <div className="max-h-[60vh] space-y-4 overflow-y-auto pr-1">
            <DesktopSourceGrid
              title="Screens"
              sources={state.screens}
              onChoose={(source) => void chooseSource(source)}
            />
            <DesktopSourceGrid
              title="Windows"
              sources={state.windows}
              onChoose={(source) => void chooseSource(source)}
            />
          </div>
        ) : null}
        {state.status === 'error' ? (
          <p className="text-muted-foreground text-sm" role="alert">
            Previews could not load. Pick a kind below and your system will ask which one.{' '}
            <button type="button" className="underline" onClick={sources.retry}>
              Retry previews
            </button>
          </p>
        ) : null}
        {previews ? null : (
          <div className="grid gap-2">
            {availableSurfaces(desktop).map((surface) => {
              const Icon = ICONS[surface.value];
              return (
                <Button
                  key={surface.value}
                  variant="outline"
                  className="h-auto min-h-12 justify-start gap-3 py-2 text-left whitespace-normal"
                  onClick={() => pick(surface.value)}
                >
                  <Icon className="size-5 shrink-0" aria-hidden="true" />
                  <span className="grid">
                    <span className="font-medium">{surface.label}</span>
                    <span className="text-muted-foreground text-xs">{surface.description}</span>
                  </span>
                </Button>
              );
            })}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
