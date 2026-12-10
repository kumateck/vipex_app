import { CalendarClock, Copy, Pencil, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PageError, PageHeader, PageShell } from '@/shared/layout';
import { MeetingFormDialog } from '../../dialogs/meeting-form-dialog';
import { MeetingInviteDialog } from '../../dialogs/meeting-invite-dialog';
import { useMeetingDetailPage } from '../../hooks/use-meeting-detail-page';
import { isMeetingOpen, meetingLink, meetingWhenWithRepeat } from '../../utils/meeting-format';
import { MeetingStatusBadge } from '../meeting-status-badge';
import { MeetingInviteeList } from './meeting-invitee-list';

/** /communication/meetings/:id — link, people and host actions for one meeting. */
export function MeetingDetailPage() {
  const page = useMeetingDetailPage();
  const meeting = page.meeting;
  const back = { to: '/communication/meetings', label: 'Meetings' };

  if (page.query.error || !meeting)
    return (
      <PageShell>
        <PageHeader title="Meeting" back={back} />
        {page.query.error ? (
          <PageError error={page.query.error} onRetry={page.query.refetch} />
        ) : (
          <p className="text-muted-foreground text-sm">Loading meeting…</p>
        )}
      </PageShell>
    );

  const open = isMeetingOpen(meeting.status);
  const manage = meeting.isHost && open;
  return (
    <PageShell>
      <PageHeader
        title={meeting.title}
        back={back}
        status={<MeetingStatusBadge status={meeting.status} />}
        description={meeting.isHost ? 'You are the host' : `Hosted by ${meeting.hostName}`}
        actions={
          open ? (
            <>
              {manage ? (
                <Button
                  variant="outline"
                  disabled={page.busy}
                  onClick={() => void page.close(meeting.status === 'live' ? 'end' : 'cancel')}
                >
                  {meeting.status === 'live' ? 'End meeting' : 'Cancel meeting'}
                </Button>
              ) : null}
              <Button onClick={page.join}>
                {meeting.isHost && meeting.status === 'scheduled' ? 'Start' : 'Join'}
              </Button>
            </>
          ) : null
        }
      />
      <section className="bg-card border-surface-border space-y-3 rounded-xl border p-4">
        <p className="flex items-center gap-2 text-sm">
          <CalendarClock className="text-muted-foreground size-4" aria-hidden="true" />
          {meetingWhenWithRepeat(meeting)} · {meeting.callType === 'audio' ? 'Audio' : 'Video'}
          {meeting.allowGuests ? ' · Guests allowed' : ' · Colleagues only'}
        </p>
        {meeting.description ? (
          <p className="text-sm whitespace-pre-line">{meeting.description}</p>
        ) : null}
        {open ? (
          <div className="flex flex-wrap items-center gap-2">
            <code className="bg-muted min-w-0 flex-1 truncate rounded-md px-3 py-2 text-xs">
              {meetingLink(window.location.origin, meeting.joinCode)}
            </code>
            <Button variant="outline" size="sm" onClick={page.copyLink}>
              <Copy className="size-4" aria-hidden="true" />
              Copy link
            </Button>
            {manage ? (
              <Button variant="ghost" size="sm" onClick={() => page.setEditOpen(true)}>
                <Pencil className="size-4" aria-hidden="true" />
                Edit
              </Button>
            ) : null}
          </div>
        ) : null}
      </section>
      <section className="bg-card border-surface-border rounded-xl border">
        <div className="border-border flex items-center justify-between border-b px-4 py-3">
          <h2 className="text-sm font-semibold">Invited ({meeting.invitees.length})</h2>
          {manage ? (
            <Button variant="outline" size="sm" onClick={() => page.setInviteOpen(true)}>
              <UserPlus className="size-4" aria-hidden="true" />
              Invite
            </Button>
          ) : null}
        </div>
        <MeetingInviteeList
          invitees={meeting.invitees}
          canManage={manage}
          busy={page.busy}
          onCopyGuestLink={page.copyGuestLink}
          onRemove={(id) => void page.removeInvitee(id)}
        />
      </section>
      {page.editOpen ? (
        <MeetingFormDialog
          open
          meeting={meeting}
          onOpenChange={page.setEditOpen}
          onSaved={() => page.setEditOpen(false)}
        />
      ) : null}
      {page.inviteOpen ? (
        <MeetingInviteDialog meeting={meeting} open onOpenChange={page.setInviteOpen} />
      ) : null}
    </PageShell>
  );
}
