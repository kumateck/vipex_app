import { Loader2 } from 'lucide-react';
import type { MeetingJoinPhase } from '../../hooks/use-meeting-join';

type Props = { phase: MeetingJoinPhase; opensAt: string | null; error: string | null };

const MESSAGES: Partial<Record<MeetingJoinPhase, string>> = {
  declined: 'The host did not let you in.',
  ended: 'This meeting has ended.',
  guests_not_allowed: 'This meeting is for invited people and colleagues only.',
  left: 'You left the meeting.',
  in_call: 'Opening the call in your workspace…',
};

/** One line under the join button explaining where the person stands. */
export function MeetingJoinStatus({ phase, opensAt, error }: Props) {
  if (phase === 'waiting')
    return (
      <p
        role="status"
        className="text-muted-foreground flex items-center justify-center gap-2 text-sm"
      >
        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        Waiting for the host to let you in…
      </p>
    );
  if (phase === 'not_started' && opensAt)
    return (
      <p role="status" className="text-muted-foreground text-sm">
        You can join from{' '}
        {new Date(opensAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}.
      </p>
    );
  if (phase === 'error' && error)
    return (
      <p role="alert" className="text-status-danger text-sm">
        {error}
      </p>
    );
  const message = MESSAGES[phase];
  return message ? (
    <p role="status" className="text-muted-foreground text-sm">
      {message}
    </p>
  ) : null;
}
