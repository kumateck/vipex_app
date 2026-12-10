import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { ColleaguePicker } from '../components/colleague-picker';
import { GuestListField } from '../components/guest-list-field';
import { useMeetingInvite } from '../hooks/use-meeting-invite';
import type { MeetingDetail } from '../types/meeting.types';

type Props = { meeting: MeetingDetail; open: boolean; onOpenChange: (open: boolean) => void };

/** Invite more colleagues or outside guests to a meeting. */
export function MeetingInviteDialog({ meeting, open, onOpenChange }: Props) {
  const invite = useMeetingInvite(meeting.id, () => onOpenChange(false));
  const invitedUserIds = meeting.invitees.flatMap((item) => (item.userId ? [item.userId] : []));
  const empty = !invite.userIds.length && !invite.guests.length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Invite people</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>Colleagues</Label>
            <ColleaguePicker
              value={invite.userIds}
              onChange={invite.setUserIds}
              exclude={invitedUserIds}
            />
          </div>
          {meeting.allowGuests ? (
            <GuestListField
              value={invite.guestText}
              onChange={invite.setGuestText}
              count={invite.guests.length}
            />
          ) : (
            <p className="text-muted-foreground text-sm">
              Outside guests are off for this meeting. Turn them on in Edit to invite them.
            </p>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button disabled={empty || invite.saving} onClick={() => void invite.submit()}>
            {invite.saving ? 'Inviting…' : 'Invite'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
