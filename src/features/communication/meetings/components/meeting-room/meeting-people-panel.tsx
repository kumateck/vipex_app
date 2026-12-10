import { Check, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CallAvatar } from '../../../call-workspace';
import { CallPeoplePanel } from '../../../components/communication-call-room/components/call-people-panel';
import type { StageTile } from '../../../components/communication-call-room/hooks/use-call-stage-tiles';
import type { MeetingLobbyRequest } from '../../types/meeting.types';

type Props = {
  tiles: StageTile[];
  waiting: MeetingLobbyRequest[];
  deciding: boolean;
  onDecide: (requestId: string, decision: 'admitted' | 'declined') => void;
  onClose: () => void;
};

/** People in the meeting, with the lobby on top for the host. */
export function MeetingPeoplePanel({ tiles, waiting, deciding, onDecide, onClose }: Props) {
  return (
    <aside className="bg-chat-panel border-chat-divider absolute inset-0 z-20 flex min-h-0 flex-col border-l sm:static sm:w-80 sm:shrink-0">
      <div className="border-chat-divider flex items-center justify-between border-b px-3 py-2">
        <h3 className="text-sm font-semibold">People</h3>
        <Button variant="ghost" size="icon-sm" aria-label="Close people" onClick={onClose}>
          <X className="size-4" aria-hidden="true" />
        </Button>
      </div>
      {waiting.length ? (
        <section aria-label="Waiting to join" className="border-chat-divider border-b p-3">
          <p className="text-muted-foreground mb-2 text-xs font-medium tracking-wide uppercase">
            Waiting to join ({waiting.length})
          </p>
          <ul className="space-y-1">
            {waiting.map((request) => (
              <li key={request.id} className="flex items-center gap-3 rounded-lg px-2 py-2">
                <CallAvatar name={request.displayName} className="size-9" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{request.displayName}</p>
                  <p className="text-muted-foreground text-xs">
                    {request.isGuest ? 'Guest' : 'Colleague'}
                  </p>
                </div>
                <Button
                  size="icon-sm"
                  variant="outline"
                  disabled={deciding}
                  aria-label={`Decline ${request.displayName}`}
                  onClick={() => onDecide(request.id, 'declined')}
                >
                  <X className="size-4" aria-hidden="true" />
                </Button>
                <Button
                  size="icon-sm"
                  disabled={deciding}
                  aria-label={`Admit ${request.displayName}`}
                  onClick={() => onDecide(request.id, 'admitted')}
                >
                  <Check className="size-4" aria-hidden="true" />
                </Button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <CallPeoplePanel tiles={tiles} />
    </aside>
  );
}
