import { describe, expect, it } from 'bun:test';
import {
  callDurationLabel,
  callIdOfMessage,
  callOutcome,
  callOutcomeLabel,
  isJoinableCall,
  matchesFilter,
  statusWord,
} from './call-history';
import { RING_DURATION_MS } from './call-state';

const NOW = Date.parse('2026-12-07T10:00:00.000Z');
const fresh = new Date(NOW - 5_000).toISOString();
const old = new Date(NOW - RING_DURATION_MS - 1).toISOString();

const call = (overrides: Record<string, unknown> = {}) => ({
  status: 'ended',
  channelId: null,
  createdAt: fresh,
  startedAt: null,
  declinedAt: null,
  ...overrides,
});

describe('callOutcome', () => {
  it('reads live calls', () => {
    expect(callOutcome(call({ status: 'active' }), true, NOW)).toBe('active');
    expect(callOutcome(call({ status: 'ringing' }), true, NOW)).toBe('ringing');
    expect(callOutcome(call({ status: 'ringing', createdAt: old }), true, NOW)).toBe('missed');
  });

  it('reads finished calls from each side', () => {
    expect(callOutcome(call({ startedAt: fresh }), true, NOW)).toBe('completed');
    expect(callOutcome(call(), true, NOW)).toBe('missed');
    expect(callOutcome(call(), false, NOW)).toBe('cancelled');
    expect(callOutcome(call({ status: 'cancelled', declinedAt: fresh }), true, NOW)).toBe(
      'declined',
    );
    expect(callOutcome(call({ status: 'cancelled' }), true, NOW)).toBe('missed');
  });

  it('says not answered to the caller', () => {
    expect(callOutcomeLabel('cancelled', false)).toBe('Not answered');
    expect(callOutcomeLabel('cancelled', true)).toBe('Cancelled');
    expect(callOutcomeLabel('active', true)).toBe('In progress');
  });
});

describe('callDurationLabel', () => {
  it('formats hh:mm:ss and skips missing or empty times', () => {
    expect(callDurationLabel('2026-12-07T10:00:00Z', '2026-12-07T11:02:05Z')).toBe('01:02:05');
    expect(callDurationLabel(null, '2026-12-07T11:02:05Z')).toBeNull();
    expect(callDurationLabel('2026-12-07T10:00:00Z', '2026-12-07T10:00:00Z')).toBeNull();
  });
});

describe('matchesFilter', () => {
  it('filters by direction and missed', () => {
    expect(matchesFilter('incoming', true, 'completed')).toBe(true);
    expect(matchesFilter('outgoing', true, 'completed')).toBe(false);
    expect(matchesFilter('missed', true, 'missed')).toBe(true);
    expect(matchesFilter('missed', false, 'missed')).toBe(false);
    expect(matchesFilter('all', false, 'cancelled')).toBe(true);
  });
});

describe('isJoinableCall', () => {
  it('is true for active and fresh ringing calls only', () => {
    expect(isJoinableCall(call({ status: 'active' }), NOW)).toBe(true);
    expect(isJoinableCall(call({ status: 'ringing' }), NOW)).toBe(true);
    expect(isJoinableCall(call({ status: 'ringing', createdAt: old }), NOW)).toBe(false);
    expect(isJoinableCall(call({ status: 'ended' }), NOW)).toBe(false);
  });
});

describe('message helpers', () => {
  it('reads the call id from a call card', () => {
    expect(callIdOfMessage({ callId: 'c1' })).toBe('c1');
    expect(callIdOfMessage({ sessionId: 'c2' })).toBe('c2');
    expect(callIdOfMessage(null)).toBeNull();
    expect(callIdOfMessage(['c1'])).toBeNull();
  });

  it('turns a status into a word', () => {
    expect(statusWord('cancelled')).toBe('Cancelled');
    expect(statusWord('answered_elsewhere')).toBe('Answered elsewhere');
    expect(statusWord('')).toBe('Call');
  });
});
