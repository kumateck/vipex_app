import { memo } from 'react';
import { CalendarClock, Copy, Users, Video } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Meeting } from '../../types/meeting.types';
import { isMeetingOpen, meetingWhenWithRepeat } from '../../utils/meeting-format';
import { MeetingStatusBadge } from '../meeting-status-badge';

type Props = {
  meeting: Meeting;
  onOpen: (id: string) => void;
  onCopy: (joinCode: string) => void;
  onJoin: (joinCode: string) => void;
};

/** One meeting: title, time, host, people, status and quick actions. */
export const MeetingListRow = memo(function MeetingListRow({
  meeting,
  onOpen,
  onCopy,
  onJoin,
}: Props) {
  const open = isMeetingOpen(meeting.status);
  return (
    <li className="hover:bg-muted/40 flex flex-wrap items-center gap-3 px-4 py-3">
      <span className="bg-primary/12 text-primary flex size-10 shrink-0 items-center justify-center rounded-full">
        <Video className="size-5" aria-hidden="true" />
      </span>
      <button
        type="button"
        className="focus-visible:ring-ring min-w-0 flex-1 rounded text-left focus-visible:ring-2 focus-visible:outline-none"
        onClick={() => onOpen(meeting.id)}
      >
        <span className="block truncate font-medium">{meeting.title}</span>
        <span className="text-muted-foreground flex flex-wrap items-center gap-x-3 text-xs">
          <span className="inline-flex items-center gap-1">
            <CalendarClock className="size-3.5" aria-hidden="true" />
            {meetingWhenWithRepeat(meeting)}
          </span>
          <span className="inline-flex items-center gap-1">
            <Users className="size-3.5" aria-hidden="true" />
            {meeting.isHost ? 'You host' : `Host: ${meeting.hostName}`} · {meeting.inviteeCount}{' '}
            invited
          </span>
        </span>
      </button>
      <MeetingStatusBadge status={meeting.status} />
      {open ? (
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Copy link for ${meeting.title}`}
            onClick={() => onCopy(meeting.joinCode)}
          >
            <Copy className="size-4" aria-hidden="true" />
          </Button>
          <Button size="sm" onClick={() => onJoin(meeting.joinCode)}>
            {meeting.isHost && meeting.status === 'scheduled' ? 'Start' : 'Join'}
          </Button>
        </div>
      ) : null}
    </li>
  );
});
