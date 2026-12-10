import { useState } from 'react';
import { BellOff, Phone, PhoneIncoming, PhoneOff, Video } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useIncomingCallTone } from '../hooks/use-incoming-call-tone';
import { CallAvatar } from './call-avatar';

type Props = {
  name: string;
  video: boolean;
  group: boolean;
  pending: 'answer' | 'decline' | null;
  error: string;
  onAnswer: () => void;
  /** Answers with the camera on; plain Answer keeps it off. */
  onAnswerWithVideo: () => void;
  onDecline: () => void;
};

/** Floating bottom-right offer, shown over any module while a call rings. */
export function IncomingCallCard({
  name,
  video,
  group,
  pending,
  error,
  onAnswer,
  onAnswerWithVideo,
  onDecline,
}: Props) {
  const [silent, setSilent] = useState(false);
  useIncomingCallTone(!silent && !pending);
  const kind = `${group ? 'group ' : ''}${video ? 'video' : 'audio'} call`;
  return (
    <section
      aria-label={`Incoming ${kind} from ${name}`}
      className="border-surface-border bg-popover text-popover-foreground fixed right-3 bottom-3 z-50 flex w-[min(22rem,calc(100vw-1.5rem))] flex-col gap-3 rounded-xl border px-4 pt-3 pb-4 shadow-xl motion-safe:animate-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-150 sm:right-6 sm:bottom-6"
    >
      <div className="text-muted-foreground flex items-center justify-between gap-3 text-xs">
        <p className="flex items-center gap-1.5" role="status" aria-live="assertive">
          <PhoneIncoming className="text-status-info size-4" aria-hidden="true" />
          Incoming {kind}
        </p>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={silent ? 'Ringtone muted' : 'Mute ringtone'}
          aria-pressed={silent}
          disabled={silent || Boolean(pending)}
          onClick={() => setSilent(true)}
        >
          <BellOff className="size-4" aria-hidden="true" />
        </Button>
      </div>
      <div className="flex min-w-0 items-center gap-3">
        <CallAvatar name={name} className="size-13 text-lg" />
        <div className="min-w-0">
          <h2 className="truncate text-lg leading-tight font-semibold">{name}</h2>
          <p className="text-muted-foreground text-sm">ViPex Workplace</p>
        </div>
      </div>
      {pending ? (
        <p className="text-muted-foreground text-xs" role="status">
          {pending === 'answer' ? 'Answering…' : 'Declining…'}
        </p>
      ) : null}
      {error ? (
        <p className="text-status-danger text-sm" role="alert">
          {error}
        </p>
      ) : null}
      <div className="grid grid-cols-3 gap-2">
        <Button
          variant="outline"
          className="text-status-danger hover:text-status-danger"
          aria-label={`Decline call from ${name}`}
          disabled={Boolean(pending)}
          onClick={onDecline}
        >
          <PhoneOff className="size-4" aria-hidden="true" />
          Decline
        </Button>
        <Button
          className="bg-status-success-solid text-status-on-solid hover:bg-status-success-solid/90"
          aria-label={`Answer ${kind} from ${name}`}
          disabled={Boolean(pending)}
          onClick={onAnswer}
        >
          <Phone className="size-4" aria-hidden="true" />
          Answer
        </Button>
        <Button
          className="bg-status-success-solid text-status-on-solid hover:bg-status-success-solid/90"
          aria-label={`Answer with video, call from ${name}`}
          disabled={Boolean(pending)}
          onClick={onAnswerWithVideo}
        >
          <Video className="size-4" aria-hidden="true" />
          Video
        </Button>
      </div>
    </section>
  );
}
