import { describe, expect, test } from 'bun:test';
import { formatVoiceTime, progressOf } from './voice-note-time';

describe('voice note time', () => {
  test('formats minutes and seconds', () => {
    expect(formatVoiceTime(7)).toBe('0:07');
    expect(formatVoiceTime(65.9)).toBe('1:05');
    expect(formatVoiceTime(-3)).toBe('0:00');
    expect(formatVoiceTime(Number.NaN)).toBe('0:00');
  });

  test('keeps progress between 0 and 1', () => {
    expect(progressOf(500, 1000)).toBe(0.5);
    expect(progressOf(2000, 1000)).toBe(1);
    expect(progressOf(10, 0)).toBe(0);
  });
});
