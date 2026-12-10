import { Mic, MicOff, Video, VideoOff } from 'lucide-react';
import { cn } from '@/lib/utils';
import { CallAvatar } from '../../../call-workspace';
import type { StageTile } from '../hooks/use-call-stage-tiles';

/** Everyone in the room, with speaking, microphone and camera state. */
export function CallPeoplePanel({ tiles }: { tiles: StageTile[] }) {
  return (
    <section aria-label="People in this call" className="min-h-0 flex-1 overflow-y-auto p-3">
      <p className="text-muted-foreground mb-2 text-xs font-medium tracking-wide uppercase">
        In call ({tiles.length})
      </p>
      <ul className="space-y-1">
        {tiles.map((tile) => (
          <li
            key={tile.userId}
            className={cn(
              'flex items-center gap-3 rounded-lg px-2 py-2',
              tile.isSpeaking && 'bg-status-success-surface',
            )}
          >
            <CallAvatar name={tile.label} className="size-9" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{tile.label}</p>
              {tile.isSpeaking ? <p className="text-status-success text-xs">Speaking</p> : null}
            </div>
            {tile.isMuted ? (
              <MicOff className="text-status-danger size-4" aria-label="Microphone off" />
            ) : (
              <Mic className="text-muted-foreground size-4" aria-label="Microphone on" />
            )}
            {tile.isVideoOff ? (
              <VideoOff className="text-muted-foreground size-4" aria-label="Camera off" />
            ) : (
              <Video className="text-muted-foreground size-4" aria-label="Camera on" />
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
