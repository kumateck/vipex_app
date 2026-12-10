import { BadRequest, Forbidden } from '@/server/utils/http-error';
import {
  canInviteToGroup,
  groupScopeFromActor,
  listActiveScopes,
  resolveGroupActorScope,
} from '../groups/group-thread-scope';
import { emitCommunicationCallCreated, emitCommunicationThreadCreated } from '../realtime';
import { createCommunicationThreadRepo } from '../threads/repository';
import { createCommunicationCallsRepo } from './repository';

/** Most colleagues one conference call can ring besides the caller. */
export const MAX_CONFERENCE_INVITEES = 12;

export function conferenceTitle(names: ReadonlyArray<string | null>) {
  const first = names.map((name) => name?.trim().split(/\s+/)[0] || 'colleague');
  const shown = first.slice(0, 3).join(', ');
  return first.length > 3 ? `Call with ${shown} +${first.length - 3}` : `Call with ${shown}`;
}

/**
 * A one-off call with chosen colleagues. It rings like a group call inside a `conference`
 * thread that holds only the call; that thread is left out of chat lists. Colleagues must be
 * people the caller could add to a group.
 */
export async function startConferenceCall(input: {
  companyId: string;
  userId: string;
  actorScope: { branchId?: string | null; locationId?: string | null; branchType?: number | null };
  userIds: string[];
  callType: 'audio' | 'video';
}) {
  const peers = [...new Set(input.userIds)].filter((id) => id !== input.userId);
  if (!peers.length) throw BadRequest('Choose at least one colleague to call');
  if (peers.length > MAX_CONFERENCE_INVITEES) {
    throw BadRequest(`A conference call can ring at most ${MAX_CONFERENCE_INVITEES} colleagues`);
  }
  const [actor, people] = await Promise.all([
    resolveGroupActorScope({ ...input, ...input.actorScope }),
    listActiveScopes(input.companyId, peers),
  ]);
  const scope = groupScopeFromActor(actor);
  if (
    people.length !== peers.length ||
    people.some((person) => !canInviteToGroup(actor, person, scope))
  ) {
    throw Forbidden('You can only call colleagues you could add to a group');
  }

  const thread = await createCommunicationThreadRepo({
    companyId: input.companyId,
    userId: input.userId,
    threadType: 'conference',
    title: conferenceTitle(people.map((person) => person.name)),
    participantUserIds: [input.userId, ...peers],
    ...scope,
  });
  emitCommunicationThreadCreated({
    companyId: input.companyId,
    id: thread.id,
    threadType: 'conference',
    userId: input.userId,
  });
  const call = await createCommunicationCallsRepo({
    companyId: input.companyId,
    userId: input.userId,
    threadId: thread.id,
    callType: input.callType,
    livekitRoomName: null,
  });
  emitCommunicationCallCreated(input.companyId, call);
  return call;
}
