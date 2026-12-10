import type { ReactNode } from 'react';
import { Check, Mic, Pause, Play, Square, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { VoiceRecordingControl } from '../hooks/use-voice-recording';
import { useObjectUrl } from '../hooks/use-object-url';
import { formatRecordingClock, isRecordingActive } from '../utils/recording-state';

type Props = { voice: VoiceRecordingControl; disabled: boolean; children?: ReactNode };

function IconAction(props: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      className="rounded-full"
      aria-label={props.label}
      title={props.label}
      onClick={props.onClick}
    >
      {props.children}
    </Button>
  );
}

function statusLabel(voice: VoiceRecordingControl) {
  if (voice.phase === 'requesting') return 'Waiting for microphone permission';
  const clock = formatRecordingClock(voice.durationSec);
  if (voice.phase === 'paused') return `Paused ${clock}`;
  if (voice.phase === 'review' || voice.phase === 'stopping') return `Voice note ${clock}`;
  return `Recording ${clock}`;
}

/** The row above the input: the mic, or the live recording with pause, review and cancel. */
export function ComposerVoiceRow({ voice, disabled, children }: Props) {
  const active = isRecordingActive(voice.phase);
  const live = voice.phase === 'recording' || voice.phase === 'paused';
  const reviewUrl = useObjectUrl(voice.phase === 'review' ? voice.file : null);

  return (
    <fieldset className="flex min-h-9 min-w-0 items-center gap-1" aria-label="Voice recording">
      {active ? (
        <>
          <span className="flex items-center gap-2 px-1 text-sm tabular-nums" role="status">
            {voice.phase === 'recording' ? (
              <span className="bg-destructive size-2 animate-pulse rounded-full" aria-hidden />
            ) : null}
            {statusLabel(voice)}
          </span>
          {reviewUrl ? (
            <audio
              src={reviewUrl}
              controls
              className="h-8 max-w-64 min-w-0 flex-1"
              aria-label="Review voice note"
            />
          ) : null}
          {live ? (
            <>
              {voice.phase === 'paused' ? (
                <IconAction label="Resume recording" onClick={voice.resume}>
                  <Play aria-hidden />
                </IconAction>
              ) : (
                <IconAction label="Pause recording" onClick={voice.pause}>
                  <Pause aria-hidden />
                </IconAction>
              )}
              <IconAction label="Stop and review" onClick={voice.stop}>
                <Square aria-hidden />
              </IconAction>
            </>
          ) : null}
          {voice.phase === 'review' ? (
            <IconAction label="Attach voice note" onClick={voice.keep}>
              <Check aria-hidden />
            </IconAction>
          ) : null}
          <IconAction label="Cancel voice recording" onClick={voice.cancel}>
            <X aria-hidden />
          </IconAction>
        </>
      ) : (
        <>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="text-muted-foreground rounded-full"
            aria-label="Record voice note"
            title="Record voice note"
            disabled={disabled}
            onClick={() => void voice.start()}
          >
            <Mic aria-hidden />
          </Button>
          {children}
          {voice.error ? (
            <span className="text-destructive text-xs" role="alert">
              {voice.error}
            </span>
          ) : null}
        </>
      )}
    </fieldset>
  );
}
