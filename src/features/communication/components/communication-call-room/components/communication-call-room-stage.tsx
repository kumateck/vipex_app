import type { ReactNode } from 'react';
import type { LocalVideoTrack } from 'livekit-client';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { StageTile } from '../hooks/use-call-stage-tiles';
import type { RemoteMediaTrack } from '../types/communication-call-room.types';
import { CommunicationCallParticipantTile } from './communication-call-participant-tile';
import { TrackRenderer } from './track-renderer';

type Props = {
  tiles: StageTile[];
  screenShare: RemoteMediaTrack | null;
  sharerLabel: string | null;
  isScreenShareLayout: boolean;
  localVideoTrack: LocalVideoTrack | null;
  remoteAudioTracks: RemoteMediaTrack[];
  focusedTile: StageTile | null;
  setFocusedTrackKey: (key: string | null) => void;
  overlay?: ReactNode;
};

/** Dark call stage: tile grid, a shared screen with a side strip, or one focused person. */
export function CommunicationCallRoomStage({
  tiles,
  screenShare,
  sharerLabel,
  isScreenShareLayout,
  localVideoTrack,
  remoteAudioTracks,
  focusedTile,
  setFocusedTrackKey,
  overlay,
}: Props) {
  const strip = isScreenShareLayout || focusedTile;
  const visible = strip
    ? tiles.filter((tile) => tile.userId !== (focusedTile?.userId ?? screenShare?.userId))
    : tiles;
  return (
    <div className="bg-call-stage text-call-stage-foreground relative flex min-h-0 flex-1 flex-col gap-2 overflow-hidden p-2 sm:flex-row sm:p-3">
      {focusedTile?.track ? (
        <StageMain
          label={`Focused on ${focusedTile.label}`}
          onClear={() => setFocusedTrackKey(null)}
        >
          <TrackRenderer
            track={focusedTile.track}
            muted
            className="absolute inset-0 size-full object-contain"
          />
        </StageMain>
      ) : isScreenShareLayout ? (
        <StageMain
          label={screenShare ? `${sharerLabel} is sharing` : 'You are sharing your screen'}
        >
          {screenShare || localVideoTrack ? (
            <TrackRenderer
              track={screenShare?.track ?? (localVideoTrack as LocalVideoTrack)}
              muted
              className="absolute inset-0 size-full object-contain"
            />
          ) : (
            <p className="text-sm opacity-80">Screen share is starting…</p>
          )}
        </StageMain>
      ) : null}
      <div
        className={cn(
          'grid min-h-0 gap-2 overflow-y-auto',
          strip
            ? 'grid-flow-col auto-cols-[10rem] sm:w-48 sm:grid-flow-row sm:auto-cols-auto sm:auto-rows-min'
            : tiles.length <= 1
              ? 'flex-1 grid-cols-1'
              : tiles.length <= 4
                ? 'flex-1 grid-cols-1 sm:grid-cols-2'
                : 'flex-1 grid-cols-2 lg:grid-cols-3',
        )}
      >
        {visible.map((tile) => (
          <CommunicationCallParticipantTile
            key={tile.userId}
            tile={tile}
            compact={Boolean(strip)}
            onFocus={setFocusedTrackKey}
          />
        ))}
      </div>
      {remoteAudioTracks.map((item) => (
        <TrackRenderer key={item.id} track={item.track} className="hidden" />
      ))}
      {overlay}
    </div>
  );
}

function StageMain({
  label,
  onClear,
  children,
}: {
  label: string;
  onClear?: () => void;
  children: ReactNode;
}) {
  return (
    <figure
      aria-label={label}
      className="relative grid min-h-48 flex-1 place-items-center overflow-hidden rounded-xl bg-black"
    >
      {children}
      <figcaption className="bg-call-stage/70 absolute top-2 left-2 flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium">
        {label}
        {onClear ? (
          <Button
            variant="ghost"
            size="icon-xs"
            className="text-call-stage-foreground hover:bg-call-stage-foreground/15 hover:text-call-stage-foreground"
            aria-label="Back to all participants"
            onClick={onClear}
          >
            <X className="size-3.5" aria-hidden="true" />
          </Button>
        ) : null}
      </figcaption>
    </figure>
  );
}
