/** Longest voice note; recording stops by itself here. */
export const MAX_VOICE_NOTE_SEC = 5 * 60;

/** Shorter recordings are treated as accidental taps and not sent. */
export const MIN_VOICE_NOTE_SEC = 1;

/** 0:07, 1:05, 12:30 */
export function formatVoiceTime(totalSec: number) {
  const safe = Math.max(0, Math.floor(Number.isFinite(totalSec) ? totalSec : 0));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

/** Playback progress from 0 to 1. */
export function progressOf(positionMs: number, durationMs: number) {
  if (!(durationMs > 0)) return 0;
  return Math.min(1, Math.max(0, positionMs / durationMs));
}
