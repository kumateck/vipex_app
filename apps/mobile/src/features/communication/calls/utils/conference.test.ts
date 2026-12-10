import { describe, expect, it } from 'bun:test';
import type { ConferenceInvitee } from '../types/conference.types';
import {
  conferenceHint,
  filterInvitees,
  MAX_CONFERENCE_INVITEES,
  toggleInvitee,
} from './conference';

const people: ConferenceInvitee[] = [
  { userId: 'a', name: 'Ama Mensah', branchName: 'Head Office', locationName: 'Front Desk' },
  { userId: 'k', name: 'Kofi Boateng', branchName: 'Kumasi', locationName: null },
];

describe('filterInvitees', () => {
  it('matches name, branch or location', () => {
    expect(filterInvitees(people, 'kofi').map((p) => p.userId)).toEqual(['k']);
    expect(filterInvitees(people, 'front').map((p) => p.userId)).toEqual(['a']);
    expect(filterInvitees(people, '  ')).toHaveLength(2);
  });
});

describe('toggleInvitee', () => {
  it('adds and removes, and stops at the limit', () => {
    expect(toggleInvitee([], 'a')).toEqual(['a']);
    expect(toggleInvitee(['a'], 'a')).toEqual([]);
    const full = Array.from({ length: MAX_CONFERENCE_INVITEES }, (_, i) => `u${i}`);
    expect(toggleInvitee(full, 'extra')).toHaveLength(MAX_CONFERENCE_INVITEES);
    expect(toggleInvitee(full, 'u0')).toHaveLength(MAX_CONFERENCE_INVITEES - 1);
  });
});

describe('conferenceHint', () => {
  it('explains what Start does', () => {
    expect(conferenceHint(0, true)).toBe('Leave your current call first.');
    expect(conferenceHint(0, false)).toContain('up to 12');
    expect(conferenceHint(1, false)).toBe('1 colleague will be rung.');
    expect(conferenceHint(3, false)).toBe('3 colleagues will be rung.');
  });
});
