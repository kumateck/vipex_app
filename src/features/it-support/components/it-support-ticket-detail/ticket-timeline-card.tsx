import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { formatDateTime } from '@/lib/dates';
import type { ItSupportTicketEvent } from '../../api/it-support.api';
import { prettyValue } from '../../utils/ticket-format';

function eventTitle(event: ItSupportTicketEvent) {
  if (event.eventType === 'internal_note') return 'Internal note added';
  if (event.eventType === 'ticket_created') return 'Ticket created';
  if (event.eventType === 'ticket_updated') return 'Ticket updated';
  return prettyValue(event.eventType);
}

interface TicketTimelineCardProps {
  events: ItSupportTicketEvent[];
  loading: boolean;
  canAddComment: boolean;
  note: string;
  onNoteChange: (value: string) => void;
  onSubmit: () => void;
  saving: boolean;
}

/** Comment box (for managers and the assignee) and the ticket's event history. */
export function TicketTimelineCard(props: TicketTimelineCardProps) {
  const { events, loading, canAddComment, note, onNoteChange, onSubmit, saving } = props;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Timeline & Comments</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {canAddComment ? (
          <div className="space-y-2">
            <Textarea
              rows={3}
              aria-label="Comment"
              placeholder="Add comment"
              value={note}
              onChange={(event) => onNoteChange(event.target.value)}
            />
            <div className="flex gap-2">
              <Button onClick={onSubmit} disabled={saving}>
                {saving ? 'Saving...' : 'Add comment'}
              </Button>
              <Button variant="outline" onClick={() => onNoteChange('')} disabled={saving}>
                Clear
              </Button>
            </div>
          </div>
        ) : (
          <p className="text-muted-foreground text-sm">
            Comments can be added by assigned personnel.
          </p>
        )}
        <ol className="space-y-3">
          {loading ? (
            <li className="text-muted-foreground text-sm">Loading timeline...</li>
          ) : events.length ? (
            events.map((event) => (
              <li key={event.id} className="space-y-1 rounded-md border p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-medium">{eventTitle(event)}</p>
                  <p className="text-muted-foreground text-xs">
                    {event.createdAt ? formatDateTime(event.createdAt) : '-'}
                  </p>
                </div>
                {event.fromStatus || event.toStatus ? (
                  <p className="text-muted-foreground text-xs">
                    {event.fromStatus ? prettyValue(event.fromStatus) : '-'} {'->'}{' '}
                    {event.toStatus ? prettyValue(event.toStatus) : '-'}
                  </p>
                ) : null}
                {event.eventNote ? (
                  <p className="text-sm whitespace-pre-wrap">{event.eventNote}</p>
                ) : null}
                <p className="text-muted-foreground text-xs">
                  By: {event.performedByUserName ?? event.performedBy ?? 'System'}
                </p>
              </li>
            ))
          ) : (
            <li className="text-muted-foreground text-sm">No timeline entries yet.</li>
          )}
        </ol>
      </CardContent>
    </Card>
  );
}
