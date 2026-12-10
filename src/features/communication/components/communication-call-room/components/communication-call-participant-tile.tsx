import { memo } from 'react';
import { Maximize2, MicOff } from 'lucide-react';
import { cn } from '@/lib/utils';
import { CallAvatar } from '../../../call-workspace';
import type { StageTile } from '../hooks/use-call-stage-tiles';
import { TrackRenderer } from './track-renderer';

/** One person on the call stage: video when their camera is on, otherwise their initials. */
export const CommunicationCallParticipantTile = memo(function CommunicationCallParticipantTile({
  tile,
  compact = false,
  onFocus,
}: {
  tile: StageTile;
  compact?: boolean;
  onFocus?: (key: string) => void;
}) {
  const showVideo = !tile.isVideoOff && Boolean(tile.track);
  const state = [tile.isMuted ? 'muted' : null, tile.isSpeaking ? 'speaking' : null]
    .filter(Boolean)
    .join(', ');
  return (
    <figure
      aria-label={state ? `${tile.label}, ${state}` : tile.label}
      className={cn(
        'bg-call-stage-foreground/6 relative grid min-h-0 place-items-center overflow-hidden rounded-xl ring-2 ring-transparent motion-safe:transition-shadow',
        compact ? 'aspect-video' : 'min-h-40',
        tile.isSpeaking && 'ring-status-success-solid',
        tile.isDominant && !compact && 'sm:col-span-2 sm:row-span-2',
      )}
    >
      {showVideo && tile.track ? (
        <TrackRenderer
          track={tile.track}
          muted
          className="absolute inset-0 size-full bg-black object-cover"
        />
      ) : (
        <CallAvatar
          name={tile.label}
          className={compact ? 'size-12 text-base' : 'size-20 text-2xl sm:size-24'}
        />
      )}
      <figcaption className="bg-call-stage/70 text-call-stage-foreground absolute bottom-2 left-2 flex max-w-[calc(100%-1rem)] items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium">
        {tile.isMuted ? (
          <MicOff className="text-status-danger-solid size-3.5 shrink-0" aria-hidden="true" />
        ) : tile.isSpeaking ? (
          <span
            className="bg-status-success-solid size-2 shrink-0 rounded-full motion-safe:animate-pulse"
            aria-hidden="true"
          />
        ) : null}
        <span className="truncate">{tile.label}</span>
      </figcaption>
      {showVideo && tile.focusKey && onFocus ? (
        <button
          type="button"
          aria-label={`Focus on ${tile.label}`}
          className="bg-call-stage/70 text-call-stage-foreground focus-visible:ring-ring absolute top-2 right-2 rounded-md p-1.5 focus-visible:ring-2 focus-visible:outline-none"
          onClick={() => onFocus(tile.focusKey ?? '')}
        >
          <Maximize2 className="size-3.5" aria-hidden="true" />
        </button>
      ) : null}
    </figure>
  );
});
