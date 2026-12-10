import { Phone, PhoneMissed, Video } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { CommunicationMessage } from '../../../../api/communication.api';
import { asRecord, firstString } from '../../utils/communication-chat-thread-detail-media';
import { prettyValue } from '../../utils/communication-chat-thread-detail-message';

const MISSED = new Set(['missed', 'declined', 'rejected', 'expired', 'cancelled', 'failed']);

/** Call bubble: type, live status from the call list, falling back to the stored status. */
export function MessageCallCard({
  message,
  liveStatus,
  isOwn,
  onJoin,
}: {
  message: CommunicationMessage;
  liveStatus: string | null;
  isOwn: boolean;
  /** Set while a group call is still going on and the reader is not in it. */
  onJoin?: () => void;
}) {
  const metadata = asRecord(message.metadataJson) ?? {};
  const callType = firstString([metadata.callType, metadata.type]) === 'video' ? 'video' : 'audio';
  const status = firstString([liveStatus, metadata.status]) ?? 'ringing';
  const missed = MISSED.has(status.toLowerCase());
  const Icon = missed ? PhoneMissed : callType === 'video' ? Video : Phone;
  return (
    <span className="flex min-w-48 items-center gap-3 py-0.5">
      <span
        aria-hidden="true"
        className={cn(
          'flex size-9 shrink-0 items-center justify-center rounded-full',
          isOwn ? 'bg-bubble-own-foreground/15' : 'bg-bubble-quote',
          missed && !isOwn && 'text-status-danger',
        )}
      >
        <Icon className="size-4" />
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-medium">
          {callType === 'video' ? 'Video call' : 'Audio call'}
        </span>
        <span className="block text-xs opacity-75">
          {onJoin ? 'Ongoing — tap Join to take part' : prettyValue(status)}
        </span>
      </span>
      {onJoin ? (
        <Button
          size="sm"
          variant={isOwn ? 'secondary' : 'default'}
          className="ml-auto shrink-0"
          onClick={onJoin}
          aria-label={`Join ${callType === 'video' ? 'video' : 'audio'} call`}
        >
          Join
        </Button>
      ) : null}
    </span>
  );
}
