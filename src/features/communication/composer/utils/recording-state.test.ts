import { describe, expect, it } from 'bun:test';
import {
  formatRecordingClock,
  initialRecordingState,
  isRecordingActive,
  recordingDurationSec,
  recordingReducer as reduce,
  type RecordingState,
} from './recording-state';

function run(...actions: Parameters<typeof reduce>[1][]): RecordingState {
  return actions.reduce(reduce, initialRecordingState);
}

describe('voice recording state', () => {
  it('goes idle → requesting → recording → stopping → review', () => {
    const recording = run({ type: 'request' }, { type: 'started', now: 1_000 });
    expect(recording.phase).toBe('recording');
    expect(isRecordingActive(recording.phase)).toBe(true);
    const stopping = reduce(recording, { type: 'stop', now: 6_000 });
    expect(stopping.phase).toBe('stopping');
    expect(recordingDurationSec(stopping, 99_000)).toBe(5);
    expect(reduce(stopping, { type: 'review' }).phase).toBe('review');
  });

  it('does not count paused time', () => {
    const state = run(
      { type: 'request' },
      { type: 'started', now: 0 },
      { type: 'pause', now: 3_000 },
      { type: 'resume', now: 10_000 },
    );
    expect(recordingDurationSec(state, 12_500)).toBe(5);
    const paused = reduce(state, { type: 'pause', now: 14_000 });
    expect(paused.phase).toBe('paused');
    expect(recordingDurationSec(paused, 60_000)).toBe(7);
  });

  it('ignores actions that do not fit the phase', () => {
    expect(reduce(initialRecordingState, { type: 'pause', now: 1 })).toBe(initialRecordingState);
    expect(reduce(initialRecordingState, { type: 'started', now: 1 })).toBe(initialRecordingState);
    const recording = run({ type: 'request' }, { type: 'started', now: 0 });
    expect(reduce(recording, { type: 'resume', now: 5 })).toBe(recording);
    expect(reduce(recording, { type: 'request' })).toBe(recording);
  });

  it('cancels or fails back to an inactive phase', () => {
    const recording = run({ type: 'request' }, { type: 'started', now: 0 });
    expect(reduce(recording, { type: 'reset' })).toEqual(initialRecordingState);
    const failed = reduce(recording, { type: 'fail', error: 'Microphone blocked' });
    expect(failed).toMatchObject({ phase: 'error', error: 'Microphone blocked' });
    expect(isRecordingActive(failed.phase)).toBe(false);
    expect(reduce(failed, { type: 'request' }).phase).toBe('requesting');
  });

  it('formats the clock', () => {
    expect(formatRecordingClock(0)).toBe('0:00');
    expect(formatRecordingClock(65)).toBe('1:05');
  });
});
