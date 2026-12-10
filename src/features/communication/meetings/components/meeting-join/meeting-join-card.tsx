import { CalendarClock, Video } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { useMeetingJoin } from '../../hooks/use-meeting-join';
import type { MeetingPublicSummary } from '../../types/meeting.types';
import { meetingWhen } from '../../utils/meeting-format';
import { MeetingJoinStatus } from './meeting-join-status';

type Props = { summary: MeetingPublicSummary; flow: ReturnType<typeof useMeetingJoin> };

const CLOSED = new Set(['ended', 'guests_not_allowed']);

/** Pre-join card: meeting details, the guest's name, and Join or Ask to join. */
export function MeetingJoinCard({ summary, flow }: Props) {
  const busy = flow.phase === 'joining' || flow.phase === 'waiting';
  const needsName = !flow.isSignedIn && !flow.name.trim();
  const actionLabel =
    flow.phase === 'declined' ? 'Ask again' : flow.phase === 'left' ? 'Rejoin' : 'Join meeting';

  return (
    <section className="bg-card border-surface-border w-full max-w-md space-y-5 rounded-xl border p-6 text-center shadow-sm">
      <span className="bg-primary/12 text-primary mx-auto flex size-14 items-center justify-center rounded-full">
        <Video className="size-6" aria-hidden="true" />
      </span>
      <div className="space-y-1">
        <h1 className="text-xl font-semibold">{summary.title}</h1>
        <p className="text-muted-foreground text-sm">Hosted by {summary.hostName}</p>
        <p className="text-muted-foreground flex items-center justify-center gap-1 text-sm">
          <CalendarClock className="size-4" aria-hidden="true" />
          {meetingWhen(summary)}
        </p>
      </div>
      {flow.isSignedIn ? (
        <p className="text-sm">
          Joining as <span className="font-medium">{flow.userName}</span>
        </p>
      ) : (
        <div className="space-y-1.5 text-left">
          <Label htmlFor="meeting-guest-name">Your name</Label>
          <Input
            id="meeting-guest-name"
            value={flow.name}
            maxLength={80}
            autoComplete="name"
            disabled={busy}
            onChange={(event) => flow.setName(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !needsName && !busy) void flow.join();
            }}
          />
        </div>
      )}
      {CLOSED.has(flow.phase) ? null : (
        <Button
          className="w-full"
          disabled={busy || needsName}
          onClick={() => void flow.join(flow.phase === 'declined')}
        >
          {flow.phase === 'joining' ? 'Joining…' : actionLabel}
        </Button>
      )}
      <MeetingJoinStatus phase={flow.phase} opensAt={flow.opensAt} error={flow.error} />
    </section>
  );
}
