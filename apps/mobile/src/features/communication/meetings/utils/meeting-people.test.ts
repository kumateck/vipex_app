import { describe, expect, it } from 'bun:test';
import { meetingPeople } from './meeting-people';

describe('meetingPeople', () => {
  it('lists the others, then you', () => {
    const room = {
      remoteParticipants: new Map([
        ['a', { identity: 'a', name: 'Ama', isMicrophoneEnabled: true }],
        ['g', { identity: 'g', name: ' ', isMicrophoneEnabled: false }],
      ]),
    };
    expect(meetingPeople(room, { id: 'me', muted: true })).toEqual([
      { id: 'a', name: 'Ama', muted: false, isLocal: false },
      { id: 'g', name: 'Guest', muted: true, isLocal: false },
      { id: 'me', name: 'You', muted: true, isLocal: true },
    ]);
  });
  it('shows only you before the room connects', () => {
    expect(meetingPeople(null, { id: 'me', muted: false })).toHaveLength(1);
  });
});
