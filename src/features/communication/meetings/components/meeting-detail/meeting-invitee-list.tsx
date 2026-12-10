import { Link2, UserMinus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CallAvatar } from '../../../call-workspace';
import type { MeetingInvitee } from '../../types/meeting.types';

type Props = {
  invitees: MeetingInvitee[];
  canManage: boolean;
  busy: boolean;
  onCopyGuestLink: (token: string) => void;
  onRemove: (inviteeId: string) => void;
};

/** Invited colleagues and guests; the host can copy guests' personal links or remove people. */
export function MeetingInviteeList({
  invitees,
  canManage,
  busy,
  onCopyGuestLink,
  onRemove,
}: Props) {
  if (!invitees.length)
    return (
      <p className="text-muted-foreground px-4 py-6 text-center text-sm">Nobody invited yet.</p>
    );
  return (
    <ul className="divide-border divide-y">
      {invitees.map((invitee) => (
        <li key={invitee.id} className="flex items-center gap-3 px-4 py-2.5">
          <CallAvatar name={invitee.name} className="size-9" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{invitee.name}</p>
            <p className="text-muted-foreground truncate text-xs">
              {invitee.isGuest ? 'Guest' : 'Colleague'}
              {invitee.email ? ` · ${invitee.email}` : ''}
            </p>
          </div>
          {canManage && invitee.inviteToken ? (
            <Button variant="ghost" size="sm" onClick={() => onCopyGuestLink(invitee.inviteToken!)}>
              <Link2 className="size-4" aria-hidden="true" />
              Copy link
            </Button>
          ) : null}
          {canManage ? (
            <Button
              variant="ghost"
              size="icon-sm"
              disabled={busy}
              aria-label={`Remove ${invitee.name}`}
              onClick={() => onRemove(invitee.id)}
            >
              <UserMinus className="size-4" aria-hidden="true" />
            </Button>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
