import type { CallParticipant } from '../types/call.types';

export type StageTile = { userId: string; name: string; muted: boolean; isLocal: boolean };

/**
 * The people on the call screen: everyone in the media room or on the call's participant list,
 * you last. Direct calls fall back to the chat name for the other person.
 */
export function stageTiles(input: {
  currentUserId: string;
  remoteIds: readonly string[];
  participants: readonly CallParticipant[];
  fallbackName: string;
  isMuted: boolean;
}): StageTile[] {
  const byId = new Map(input.participants.map((item) => [item.userId, item]));
  const ids = new Set<string>(input.remoteIds);
  for (const item of input.participants) ids.add(item.userId);
  ids.delete(input.currentUserId);
  const others = [...ids].map((userId) => {
    const known = byId.get(userId);
    return {
      userId,
      name: known?.displayName?.trim() || (ids.size === 1 ? input.fallbackName : 'Guest'),
      muted: Boolean(known?.isMuted),
      isLocal: false,
    };
  });
  return [
    ...others,
    { userId: input.currentUserId, name: 'You', muted: input.isMuted, isLocal: true },
  ];
}
