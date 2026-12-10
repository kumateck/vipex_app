import type { RecordingPhase } from '../types/composer.types';

export type RecordingState = {
  phase: RecordingPhase;
  /** Milliseconds recorded before the current run (pauses do not count). */
  accumulatedMs: number;
  /** When the current run started, or null while paused or not recording. */
  runStartedAt: number | null;
  error: string | null;
};

export type RecordingAction =
  | { type: 'request' }
  | { type: 'started'; now: number }
  | { type: 'pause'; now: number }
  | { type: 'resume'; now: number }
  | { type: 'stop'; now: number }
  | { type: 'review' }
  | { type: 'fail'; error: string }
  | { type: 'reset' };

export const initialRecordingState: RecordingState = {
  phase: 'idle',
  accumulatedMs: 0,
  runStartedAt: null,
  error: null,
};

function closeRun(state: RecordingState, now: number) {
  return state.runStartedAt === null
    ? state.accumulatedMs
    : state.accumulatedMs + Math.max(0, now - state.runStartedAt);
}

/** Voice recording phases: idle → requesting → recording ⇄ paused → stopping → review. */
export function recordingReducer(state: RecordingState, action: RecordingAction): RecordingState {
  switch (action.type) {
    case 'request':
      return state.phase === 'idle' || state.phase === 'error'
        ? { ...initialRecordingState, phase: 'requesting' }
        : state;
    case 'started':
      return state.phase === 'requesting'
        ? { ...state, phase: 'recording', runStartedAt: action.now }
        : state;
    case 'pause':
      return state.phase === 'recording'
        ? {
            ...state,
            phase: 'paused',
            accumulatedMs: closeRun(state, action.now),
            runStartedAt: null,
          }
        : state;
    case 'resume':
      return state.phase === 'paused'
        ? { ...state, phase: 'recording', runStartedAt: action.now }
        : state;
    case 'stop':
      return state.phase === 'recording' || state.phase === 'paused'
        ? {
            ...state,
            phase: 'stopping',
            accumulatedMs: closeRun(state, action.now),
            runStartedAt: null,
          }
        : state;
    case 'review':
      return state.phase === 'stopping' ? { ...state, phase: 'review' } : state;
    case 'fail':
      return { ...initialRecordingState, phase: 'error', error: action.error };
    case 'reset':
      return initialRecordingState;
  }
}

/** Whole seconds recorded so far, pauses excluded. */
export function recordingDurationSec(state: RecordingState, now: number) {
  return Math.floor(closeRun(state, now) / 1000);
}

export function isRecordingActive(phase: RecordingPhase) {
  return phase !== 'idle' && phase !== 'error';
}

export function formatRecordingClock(totalSec: number) {
  const safe = Math.max(0, Math.floor(totalSec));
  return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, '0')}`;
}
