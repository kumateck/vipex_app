import { memo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDownLeft, ArrowUpRight, Phone, Video } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { CallAvatar } from '../../../call-workspace';
import {
  callDurationLabel,
  callOutcomeLabel,
  callTimeLabel,
  isUnanswered,
} from '../communication-calls-utils';
import type { CallHistoryRow as Row } from '../hooks/use-call-history';

/** Avatar, name, direction · outcome · media · duration, time, and call back. */
export const CallHistoryRow = memo(function CallHistoryRow({
  row,
  busy,
  disabled,
  onRedial,
}: {
  row: Row;
  busy: boolean;
  disabled: boolean;
  onRedial: (row: Row) => void;
}) {
  const { call, name, incoming, outcome } = row;
  const video = call.callType === 'video';
  const Direction = incoming ? ArrowDownLeft : ArrowUpRight;
  const Media = video ? Video : Phone;
  const duration = callDurationLabel(call.startedAt, call.endedAt);
  const live = outcome === 'active' || outcome === 'ringing';
  return (
    <li className="hover:bg-muted/50 flex items-center gap-3 px-3 py-3 sm:px-4">
      <CallAvatar name={name} className="size-11" />
      <div className="min-w-0 flex-1">
        {row.hasConversation ? (
          <Link
            to={`/communication/chat/${call.threadId}`}
            aria-label={`Open conversation with ${name}`}
            className="block truncate font-semibold hover:underline"
          >
            {name}
          </Link>
        ) : (
          <p className="truncate font-semibold">{name}</p>
        )}
        <p
          className={cn(
            'text-muted-foreground flex flex-wrap items-center gap-x-1.5 text-sm',
            isUnanswered(outcome) && 'text-status-danger',
          )}
        >
          <Direction
            className="size-3.5"
            role="img"
            aria-label={incoming ? 'Incoming' : 'Outgoing'}
          />
          <span>{callOutcomeLabel(outcome, incoming)}</span>
          <Media className="size-3.5" role="img" aria-label={video ? 'Video call' : 'Audio call'} />
          {duration ? <span className="tabular-nums">{duration}</span> : null}
        </p>
      </div>
      <time
        dateTime={call.createdAt ?? undefined}
        title={call.createdAt ? new Date(call.createdAt).toLocaleString() : undefined}
        className="text-muted-foreground shrink-0 text-xs"
      >
        {callTimeLabel(call.createdAt)}
      </time>
      {live ? (
        <Button size="sm" variant="outline" asChild>
          <Link to={`/communication/calls/${call.id}`}>Open</Link>
        </Button>
      ) : row.canRedial ? (
        <Button
          size="icon"
          variant="ghost"
          aria-label={`${video ? 'Video' : 'Audio'} call ${name}`}
          disabled={disabled || busy}
          onClick={() => onRedial(row)}
        >
          <Media className="size-4" aria-hidden="true" />
        </Button>
      ) : null}
    </li>
  );
});
