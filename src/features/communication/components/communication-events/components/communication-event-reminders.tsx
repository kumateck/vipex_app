import { memo } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { CommunicationEventItem } from '../types/communication-events.types';

const timeLabel = (date: Date | null | undefined) =>
  date ? date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-';

/** Events whose reminder window is open now (up to five), each with Dismiss and Open. */
export const CommunicationEventReminders = memo(function CommunicationEventReminders({
  events,
  onDismiss,
}: {
  events: readonly CommunicationEventItem[];
  onDismiss: (messageId: string) => void;
}) {
  if (!events.length) return null;
  return (
    <Card className="border-primary/40 bg-primary/5">
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Reminder Notifications</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {events.slice(0, 5).map((event) => (
          <div
            key={`reminder-${event.messageId}`}
            className="flex items-center justify-between gap-2 rounded-md border bg-background/70 p-2"
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{event.title}</p>
              <p className="truncate text-xs text-muted-foreground">
                Starts at {timeLabel(event.startsAtDate)}
                {' • '}reminder {event.reminderMinutes}m before
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="ghost" onClick={() => onDismiss(event.messageId)}>
                Dismiss
              </Button>
              <Link
                className="text-xs underline"
                to={
                  event.meetingId
                    ? `/communication/meetings/${event.meetingId}`
                    : `/communication/chat/${event.threadId}`
                }
              >
                Open
              </Link>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
});
