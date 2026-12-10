import type { CommunicationThread, MobileUserOption } from '@mobile/types/communication';
import type { ConversationMessage } from '../types/conversation.types';

/** The server takes at most ten target conversations per forward. */
export const MAX_FORWARD_TARGETS = 10;

/** Same as the server: live events (calls, meetings) and deleted messages are not forwarded. */
const NOT_FORWARDABLE = new Set(['call', 'meeting', 'meeting_reminder', 'system']);

export type ForwardTarget = { id: string; label: string; kind: 'direct' | 'group' };

function isDeleted(message: ConversationMessage) {
  return Boolean(message.deletedAt);
}

function metadataOf(message: ConversationMessage): Record<string, unknown> {
  const value = message.metadataJson;
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

export function isForwardable(message: ConversationMessage) {
  return (
    !message._optimistic && !isDeleted(message) && !NOT_FORWARDABLE.has(message.messageType ?? '')
  );
}

export function isForwarded(message: ConversationMessage) {
  const from = metadataOf(message).forwardedFrom;
  return Boolean(from && typeof from === 'object');
}

/** Your direct and group conversations other than this one, newest first. */
export function forwardTargets(
  threads: readonly CommunicationThread[],
  usersById: ReadonlyMap<string, MobileUserOption>,
  currentThreadId: string,
): ForwardTarget[] {
  return threads
    .filter(
      (thread) =>
        thread.id !== currentThreadId &&
        !thread.isArchived &&
        (thread.threadType === 'direct' || thread.threadType === 'group'),
    )
    .map((thread) => ({
      thread,
      at: Date.parse(thread.lastMessage?.createdAt ?? thread.lastMessageAt ?? '') || 0,
    }))
    .sort((a, b) => b.at - a.at)
    .map(({ thread }) => {
      const kind = thread.threadType === 'group' ? 'group' : 'direct';
      const peer = thread.directPeerUserId ? usersById.get(thread.directPeerUserId) : undefined;
      const label =
        kind === 'direct'
          ? peer?.fullname?.trim() || thread.title?.trim() || 'Direct chat'
          : thread.title?.trim() || 'Group';
      return { id: thread.id, label, kind };
    });
}

/** Text to copy: one message's text, or "Sender: text" lines in conversation order. */
export function copyTextOf(
  messages: readonly ConversationMessage[],
  nameOf: (message: ConversationMessage) => string,
) {
  const withText = messages
    .filter((message) => !isDeleted(message) && message.body?.trim())
    .sort((a, b) => (Date.parse(a.createdAt ?? '') || 0) - (Date.parse(b.createdAt ?? '') || 0));
  if (withText.length === 1) return withText[0]!.body!.trim();
  return withText.map((message) => `${nameOf(message)}: ${message.body!.trim()}`).join('\n');
}
