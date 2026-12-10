import type { ConferenceInvitee } from '../types/conference.types';

/** The server rings at most this many colleagues in one conference call. */
export const MAX_CONFERENCE_INVITEES = 12;

/** Colleagues whose name, branch or location contains the search text. */
export function filterInvitees(invitees: readonly ConferenceInvitee[], search: string) {
  const term = search.trim().toLowerCase();
  if (!term) return [...invitees];
  return invitees.filter((person) =>
    [person.name, person.branchName, person.locationName].some((value) =>
      value?.toLowerCase().includes(term),
    ),
  );
}

/** Adds or removes one colleague; adding stops at the limit. */
export function toggleInvitee(selected: readonly string[], userId: string) {
  if (selected.includes(userId)) return selected.filter((id) => id !== userId);
  if (selected.length >= MAX_CONFERENCE_INVITEES) return [...selected];
  return [...selected, userId];
}

/** The line under the list: what Start will do, or why it can't. */
export function conferenceHint(count: number, inCall: boolean) {
  if (inCall) return 'Leave your current call first.';
  if (!count) return `Choose up to ${MAX_CONFERENCE_INVITEES} colleagues to ring together.`;
  return `${count} colleague${count > 1 ? 's' : ''} will be rung.`;
}
