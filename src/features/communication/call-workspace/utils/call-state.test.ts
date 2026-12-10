import { describe, expect, it } from 'bun:test';
import {
  callPhaseLabel,
  deriveCallPhase,
  elapsedLabel,
  initialsOf,
  isTerminalCall,
} from './call-state';

const base = {
  loading: false,
  currentUserId: 'me',
  mediaConnected: false,
  mediaConnecting: false,
  failed: false,
};
const direct = { initiatorUserId: 'caller', channelId: null };

describe('call phase', () => {
  it('follows an answered call from incoming to active to ended', () => {
    const ringing = { ...direct, status: 'ringing' };
    expect(deriveCallPhase({ ...base, call: ringing })).toBe('idle');
    expect(deriveCallPhase({ ...base, call: ringing, mediaConnecting: true })).toBe('connecting');
    expect(deriveCallPhase({ ...base, call: ringing, mediaConnected: true })).toBe('connected');
    const active = { ...direct, status: 'active' };
    expect(deriveCallPhase({ ...base, call: active, mediaConnected: true })).toBe('connected');
    const ended = { ...direct, status: 'ended' };
    expect(deriveCallPhase({ ...base, call: ended, mediaConnected: true })).toBe('ended');
  });

  it('shows ringing to the caller until the callee joins', () => {
    const call = { status: 'ringing', initiatorUserId: 'me', channelId: null };
    expect(deriveCallPhase({ ...base, call, mediaConnected: true })).toBe('ringing');
    expect(callPhaseLabel('ringing')).toBe('Ringing…');
  });

  it('treats a declined (cancelled) call as ended', () => {
    const call = { ...direct, status: 'cancelled' };
    expect(deriveCallPhase({ ...base, call })).toBe('ended');
    expect(isTerminalCall(call)).toBe(true);
    expect(isTerminalCall({ status: 'ringing' })).toBe(false);
  });

  it('reports loading, missing and failed calls', () => {
    expect(deriveCallPhase({ ...base, call: null, loading: true })).toBe('loading');
    expect(deriveCallPhase({ ...base, call: null })).toBe('unavailable');
    const call = { ...direct, status: 'active' };
    expect(deriveCallPhase({ ...base, call, failed: true })).toBe('unavailable');
    expect(callPhaseLabel('unavailable')).toBe('Call unavailable');
  });
});

describe('elapsed time', () => {
  const startedAt = '2026-12-06T10:00:00.000Z';
  const at = (seconds: number) => Date.parse(startedAt) + seconds * 1000;

  it('counts mm:ss and switches to h:mm:ss after an hour', () => {
    expect(elapsedLabel(startedAt, at(0))).toBe('00:00');
    expect(elapsedLabel(startedAt, at(65))).toBe('01:05');
    expect(elapsedLabel(startedAt, at(3725))).toBe('1:02:05');
  });

  it('is empty before start and never negative', () => {
    expect(elapsedLabel(null, at(5))).toBeNull();
    expect(elapsedLabel('not a date', at(5))).toBeNull();
    expect(elapsedLabel(startedAt, at(-30))).toBe('00:00');
  });
});

describe('initials', () => {
  it('uses first and last names', () => {
    expect(initialsOf('Prince Kofi Demo')).toBe('PD');
    expect(initialsOf('ama')).toBe('AM');
    expect(initialsOf('  ')).toBe('?');
  });
});
