import { Loader2 } from 'lucide-react';
import { useMeetingJoinPage } from '../../hooks/use-meeting-join-page';
import { MeetingRoom } from '../meeting-room/meeting-room';
import { MeetingJoinCard } from './meeting-join-card';

/** /meet/:code — the join card for colleagues and guests, then the room. */
export function MeetingJoinPage() {
  const { summary, flow, shareLink } = useMeetingJoinPage();

  if (flow.phase === 'joined' && flow.joined)
    return (
      <MeetingRoom
        meetingId={flow.joined.meetingId}
        title={flow.joined.title}
        identity={flow.joined.livekit.identity}
        isHost={flow.joined.isHost}
        shareLink={shareLink}
        getToken={flow.getToken}
        onLeave={flow.leave}
      />
    );

  return (
    <main className="bg-chat-canvas flex min-h-dvh items-center justify-center p-4">
      {summary.isLoading ? (
        <Loader2
          className="text-muted-foreground size-6 animate-spin"
          aria-label="Loading meeting"
        />
      ) : summary.data ? (
        <MeetingJoinCard summary={summary.data} flow={flow} />
      ) : (
        <section className="bg-card border-surface-border max-w-md space-y-2 rounded-xl border p-6 text-center">
          <h1 className="text-lg font-semibold">Meeting not found</h1>
          <p className="text-muted-foreground text-sm">
            Check the link with the person who invited you.
          </p>
        </section>
      )}
    </main>
  );
}
