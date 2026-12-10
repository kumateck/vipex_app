import { useCallback, useEffect, useRef, useState } from 'react';
import { notifyError } from '@mobile/lib/notify';
import type { PickedFile } from '@mobile/features/communication/attachments';
import { ensureMicrophonePermission, VoiceRecorder } from '../services/voice-recorder';
import { voicePlayer } from '../services/voice-player';
import { MAX_VOICE_NOTE_SEC, MIN_VOICE_NOTE_SEC } from '../utils/voice-note-time';

const TOO_SHORT_MESSAGE = 'Record for at least a second to send a voice note.';

type Params = {
  /** Hands the finished recording to the attachment sender, which uploads and sends it. */
  onRecorded: (files: PickedFile[]) => void;
};

/**
 * Records one voice note. Recording stops by itself at the length limit and is sent; Delete
 * throws it away. Leaving the screen while recording discards the recording.
 */
export function useVoiceRecorder({ onRecorded }: Params) {
  const [recording, setRecording] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const recorder = useRef<VoiceRecorder | null>(null);
  const busy = useRef(false);
  const elapsed = useRef(0);
  const onRecordedRef = useRef(onRecorded);
  onRecordedRef.current = onRecorded;

  const finish = useCallback(async (send: boolean) => {
    const active = recorder.current;
    if (!active) return;
    recorder.current = null;
    setRecording(false);
    const tooShort = elapsed.current < MIN_VOICE_NOTE_SEC * 1000;
    const durationSec = Math.max(MIN_VOICE_NOTE_SEC, Math.round(elapsed.current / 1000));
    let uri: string | null = null;
    try {
      uri = await active.stop();
    } catch (error) {
      // Android cannot finish a recording that has almost no audio yet; that is the same
      // as a recording that is too short, not a failure.
      if (!send) return;
      if (tooShort) notifyError('Too short', TOO_SHORT_MESSAGE);
      else notifyError('Couldn’t record', error instanceof Error ? error.message : 'Try again.');
      return;
    }
    if (!send || !uri) return;
    if (tooShort) {
      notifyError('Too short', TOO_SHORT_MESSAGE);
      return;
    }
    onRecordedRef.current([
      { uri, name: `voice-note-${Date.now()}.m4a`, type: 'audio/mp4', size: null, durationSec },
    ]);
  }, []);

  const start = useCallback(async () => {
    if (recorder.current || busy.current) return;
    busy.current = true;
    try {
      if (!(await ensureMicrophonePermission())) {
        notifyError('Microphone off', 'Allow the microphone in Settings to record voice notes.');
        return;
      }
      await voicePlayer.stop();
      const next = new VoiceRecorder();
      recorder.current = next;
      elapsed.current = 0;
      setElapsedMs(0);
      setRecording(true);
      await next.start((ms) => {
        elapsed.current = ms;
        setElapsedMs(ms);
        if (ms >= MAX_VOICE_NOTE_SEC * 1000) void finish(true);
      });
    } catch (error) {
      recorder.current = null;
      setRecording(false);
      notifyError('Couldn’t record', error instanceof Error ? error.message : 'Try again.');
    } finally {
      busy.current = false;
    }
  }, [finish]);

  const send = useCallback(() => finish(true), [finish]);
  const cancel = useCallback(() => finish(false), [finish]);

  useEffect(
    () => () => {
      void recorder.current?.stop().catch(() => undefined);
      recorder.current = null;
    },
    [],
  );

  return { recording, elapsedSec: elapsedMs / 1000, start, send, cancel };
}

export type VoiceRecorderControls = ReturnType<typeof useVoiceRecorder>;
