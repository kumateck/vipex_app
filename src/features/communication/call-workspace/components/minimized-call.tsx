import { AppWindow, Mic, MicOff, PhoneOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { RemoteMediaTrack } from '../../components/communication-call-room/types/communication-call-room.types';
import { TrackRenderer } from '../../components/communication-call-room/components/track-renderer';
import { useCallElapsed } from '../hooks/use-call-elapsed';
import { CallAvatar } from './call-avatar';

type Props = {
  title: string;
  status: string;
  startedAt: string | null;
  muted: boolean;
  canMute: boolean;
  tracks: RemoteMediaTrack[];
  expand: () => void;
  mute: () => void;
  leave: () => void;
};

/**
 * Companion card kept in the shell while the stage is minimized. Remote audio keeps
 * playing here, so navigating between modules does not drop the call.
 */
export function MinimizedCall({
  title,
  status,
  startedAt,
  muted,
  canMute,
  tracks,
  expand,
  mute,
  leave,
}: Props) {
  const elapsed = useCallElapsed(startedAt);
  return (
    <aside
      aria-label={`Call with ${title}`}
      className="border-surface-border bg-popover text-popover-foreground fixed right-3 bottom-3 z-50 flex w-[min(20rem,calc(100vw-1.5rem))] flex-col gap-3 rounded-xl border p-4 shadow-xl sm:right-6 sm:bottom-6"
    >
      <div className="flex min-w-0 items-center gap-3">
        <CallAvatar name={title} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{title}</p>
          <p className="text-muted-foreground text-sm tabular-nums" role="status">
            {elapsed ?? status}
          </p>
        </div>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={muted ? 'Unmute microphone' : 'Mute microphone'}
          aria-pressed={muted}
          disabled={!canMute}
          onClick={mute}
        >
          {muted ? (
            <MicOff className="text-status-danger size-4" aria-hidden="true" />
          ) : (
            <Mic className="size-4" aria-hidden="true" />
          )}
        </Button>
      </div>
      {tracks.map((item) => (
        <TrackRenderer key={item.id} track={item.track} className="hidden" />
      ))}
      <div className="grid grid-cols-2 gap-2">
        <Button variant="outline" onClick={expand}>
          <AppWindow className="size-4" aria-hidden="true" />
          Show call
        </Button>
        <Button
          className="bg-status-danger-solid text-status-on-solid hover:bg-status-danger-solid/90"
          onClick={leave}
        >
          <PhoneOff className="size-4" aria-hidden="true" />
          Hang up
        </Button>
      </div>
    </aside>
  );
}
