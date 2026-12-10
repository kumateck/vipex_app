import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import {
  getFileExtensionByMimeType,
  normalizeMimeType,
  pickSupportedRecorderMimeType,
} from '../../components/communication-chat-thread-detail/utils/communication-chat-thread-detail-media';
import {
  initialRecordingState,
  recordingDurationSec,
  recordingReducer,
} from '../utils/recording-state';

type Params = { onKeep: (file: File, durationSec: number) => void };

function permissionMessage(error: unknown) {
  const name = error instanceof DOMException ? error.name : '';
  if (name === 'NotAllowedError') return 'Microphone access was blocked. Allow it to record.';
  if (name === 'NotFoundError') return 'No microphone was found.';
  return 'The recording could not start.';
}

/** Inline voice notes: record, pause and resume, stop to review (playback), keep or cancel. */
export function useVoiceRecording({ onKeep }: Params) {
  const [state, dispatch] = useReducer(recordingReducer, initialRecordingState);
  const [file, setFile] = useState<File | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const recorder = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const chunks = useRef<Blob[]>([]);
  const keepResult = useRef(true);

  const release = useCallback(() => {
    for (const track of stream.current?.getTracks() ?? []) track.stop();
    stream.current = null;
    recorder.current = null;
  }, []);

  useEffect(() => release, [release]);

  useEffect(() => {
    if (state.phase !== 'recording') return;
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, [state.phase]);

  const start = useCallback(async () => {
    if (
      typeof window === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      !window.MediaRecorder
    ) {
      dispatch({ type: 'fail', error: 'Voice recording is not supported in this browser.' });
      return;
    }
    dispatch({ type: 'request' });
    setFile(null);
    try {
      const media = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = pickSupportedRecorderMimeType('audio') ?? undefined;
      const next = new window.MediaRecorder(media, mimeType ? { mimeType } : undefined);
      stream.current = media;
      recorder.current = next;
      chunks.current = [];
      keepResult.current = true;
      next.ondataavailable = (event) => {
        if (event.data.size > 0) chunks.current.push(event.data);
      };
      next.onstop = () => {
        const type = normalizeMimeType(chunks.current[0]?.type || mimeType || 'audio/webm');
        const blob = new Blob(chunks.current, { type });
        chunks.current = [];
        release();
        if (!keepResult.current || blob.size === 0) {
          dispatch({ type: 'reset' });
          return;
        }
        const extension = getFileExtensionByMimeType(type, 'webm');
        setFile(new File([blob], `voice-note-${Date.now()}.${extension}`, { type }));
        dispatch({ type: 'review' });
      };
      next.start();
      dispatch({ type: 'started', now: Date.now() });
      setNow(Date.now());
    } catch (error) {
      release();
      dispatch({ type: 'fail', error: permissionMessage(error) });
    }
  }, [release]);

  const pause = useCallback(() => {
    if (recorder.current?.state !== 'recording') return;
    recorder.current.pause();
    dispatch({ type: 'pause', now: Date.now() });
  }, []);

  const resume = useCallback(() => {
    if (recorder.current?.state !== 'paused') return;
    recorder.current.resume();
    dispatch({ type: 'resume', now: Date.now() });
    setNow(Date.now());
  }, []);

  const stop = useCallback(() => {
    if (!recorder.current || recorder.current.state === 'inactive') return;
    keepResult.current = true;
    dispatch({ type: 'stop', now: Date.now() });
    recorder.current.stop();
  }, []);

  const cancel = useCallback(() => {
    keepResult.current = false;
    if (recorder.current && recorder.current.state !== 'inactive') recorder.current.stop();
    else release();
    setFile(null);
    dispatch({ type: 'reset' });
  }, [release]);

  const durationSec = recordingDurationSec(state, now);
  const keep = useCallback(() => {
    if (file) onKeep(file, Math.max(1, durationSec));
    setFile(null);
    dispatch({ type: 'reset' });
  }, [durationSec, file, onKeep]);

  return {
    phase: state.phase,
    error: state.error,
    durationSec,
    file,
    start,
    pause,
    resume,
    stop,
    cancel,
    keep,
  };
}

export type VoiceRecordingControl = ReturnType<typeof useVoiceRecording>;
