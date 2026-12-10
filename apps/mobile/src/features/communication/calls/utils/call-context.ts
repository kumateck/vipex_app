import type { CommunicationThread, MobileUserOption } from '@mobile/types/communication';
import type { CallContext, CallSession } from '../types/call.types';

/**
 * Names a call for the call screens: the other person for a direct chat, the group title for a
 * group, "Conference call" for a conference. Falls back to the caller's name when the chat is not in the list.
 */
export function callContextFor(
  call: Pick<CallSession, 'threadId' | 'initiatorUserId'>,
  threads: readonly CommunicationThread[],
  usersById: ReadonlyMap<string, MobileUserOption>,
): CallContext & { callerName: string } {
  const thread = threads.find((item) => item.id === call.threadId);
  const caller = call.initiatorUserId ? usersById.get(call.initiatorUserId) : undefined;
  const callerName = caller?.fullname?.trim() || 'Someone';
  // A conference rings several people like a group call, without a group chat.
  const isConference = thread?.threadType === 'conference';
  const isGroup = thread?.threadType === 'group' || isConference;
  const peer = thread?.directPeerUserId ? usersById.get(thread.directPeerUserId) : undefined;
  const title = isConference
    ? 'Conference call'
    : isGroup
      ? thread?.title?.trim() || 'Group call'
      : peer?.fullname?.trim() || thread?.title?.trim() || callerName;
  return { threadId: call.threadId ?? '', title, isGroup, callerName };
}
