import type { CallParticipant } from '../types/communication-call-room.types';

/** People who joined by a guest link: LiveKit identities `guest-…`, labelled as guests. */
export function guestParticipants(people: CallParticipant[]): CallParticipant[] {
  return people
    .filter((person) => person.userId.startsWith('guest-'))
    .map((person) => {
      const name = person.displayName?.trim();
      return { ...person, displayName: name && name !== 'Guest' ? `${name} (guest)` : 'Guest' };
    });
}
