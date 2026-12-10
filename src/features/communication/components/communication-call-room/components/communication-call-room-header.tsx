import { Maximize, Minimize, Minimize2, Phone, Video } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { ReactNode } from 'react';
import {
  CallAvatar,
  callPhaseLabel,
  useCallElapsed,
  type CallPhase,
} from '../../../call-workspace';

type Props = {
  title: string;
  video: boolean;
  group: boolean;
  phase: CallPhase;
  startedAt: string | null;
  fullscreen: boolean;
  onToggleFullscreen: () => void;
  onMinimize: () => void;
  /** Extra header actions, such as the group call guest link. */
  actions?: ReactNode;
};

/** Name, live phase, elapsed time, fullscreen and minimize (Escape also minimizes). */
export function CommunicationCallRoomHeader({
  title,
  video,
  group,
  phase,
  startedAt,
  fullscreen,
  onToggleFullscreen,
  onMinimize,
  actions,
}: Props) {
  const elapsed = useCallElapsed(phase === 'connected' ? startedAt : null);
  const Kind = video ? Video : Phone;
  return (
    <header className="bg-chat-panel border-chat-divider flex shrink-0 items-center gap-3 border-b px-4 py-3">
      <CallAvatar name={title} className="size-10" />
      <div className="min-w-0 flex-1">
        <h2 className="truncate text-lg leading-tight font-semibold">{title}</h2>
        <p className="text-muted-foreground flex items-center gap-1.5 text-sm">
          <Kind className="size-3.5" aria-hidden="true" />
          <span className="sr-only">{`${group ? 'Group ' : ''}${video ? 'video' : 'audio'} call, `}</span>
          <span role="status" aria-live="polite">
            {callPhaseLabel(phase)}
          </span>
          {elapsed ? (
            <>
              <span aria-hidden="true">·</span>
              <span role="timer" aria-label="Call duration" className="tabular-nums">
                {elapsed}
              </span>
            </>
          ) : null}
        </p>
      </div>
      {actions}
      <Button
        variant="ghost"
        size="icon"
        aria-label={fullscreen ? 'Exit full screen' : 'Full screen'}
        onClick={onToggleFullscreen}
      >
        {fullscreen ? <Minimize className="size-4" /> : <Maximize className="size-4" />}
      </Button>
      <Button variant="ghost" size="icon" aria-label="Minimize call" onClick={onMinimize}>
        <Minimize2 className="size-4" />
      </Button>
    </header>
  );
}
