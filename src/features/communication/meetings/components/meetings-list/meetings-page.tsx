import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Video } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { ListPage } from '@/shared/layout';
import { MeetingFormDialog } from '../../dialogs/meeting-form-dialog';
import { useMeetingsPage } from '../../hooks/use-meetings-page';
import { MeetingListRow } from './meeting-list-row';

/** /communication/meetings — upcoming and past meetings, with create and instant start. */
export function MeetingsPage() {
  const page = useMeetingsPage();
  const navigate = useNavigate();
  const join = useCallback((joinCode: string) => navigate(`/meet/${joinCode}`), [navigate]);
  const meetings = page.list.data ?? [];

  return (
    <ListPage
      title="Meetings"
      description="Meeting links for colleagues and outside guests."
      error={page.list.error}
      onRetry={page.list.refetch}
      actions={
        <>
          <Button variant="outline" disabled={page.starting} onClick={() => void page.startNow()}>
            <Video className="size-4" aria-hidden="true" />
            {page.starting ? 'Starting…' : 'Start now'}
          </Button>
          <Button onClick={() => page.setFormOpen(true)}>
            <Plus className="size-4" aria-hidden="true" />
            New meeting
          </Button>
        </>
      }
      aboveTable={
        <ToggleGroup
          type="single"
          variant="outline"
          size="sm"
          value={page.scope}
          onValueChange={(next) => next && page.setScope(next as 'upcoming' | 'past')}
          aria-label="Show meetings"
        >
          <ToggleGroupItem value="upcoming">Upcoming</ToggleGroupItem>
          <ToggleGroupItem value="past">Past</ToggleGroupItem>
        </ToggleGroup>
      }
    >
      <ul className="bg-card border-surface-border divide-border divide-y rounded-xl border">
        {page.list.isLoading ? (
          <li className="text-muted-foreground px-4 py-6 text-center text-sm">Loading meetings…</li>
        ) : meetings.length ? (
          meetings.map((meeting) => (
            <MeetingListRow
              key={meeting.id}
              meeting={meeting}
              onOpen={page.openMeeting}
              onCopy={page.copyLink}
              onJoin={join}
            />
          ))
        ) : (
          <li className="text-muted-foreground px-4 py-6 text-center text-sm">
            {page.scope === 'upcoming' ? 'No upcoming meetings.' : 'No past meetings.'}
          </li>
        )}
      </ul>
      {page.formOpen ? (
        <MeetingFormDialog
          open
          onOpenChange={page.setFormOpen}
          onSaved={(meeting) => {
            page.setFormOpen(false);
            page.openMeeting(meeting.id);
          }}
        />
      ) : null}
    </ListPage>
  );
}
