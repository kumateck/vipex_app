import type { CommunicationMessage } from '../../../api/communication.api';
import { isWithinMinutes } from './communication-chat-thread-detail-message';

/** Mirrors the server: live events (calls, meetings) and deleted messages are not forwarded. */
const NON_FORWARDABLE_TYPES = new Set(['call', 'meeting', 'meeting_reminder', 'system']);

/** Same window the server enforces for edits and deletes. */
export const EDIT_DELETE_WINDOW_MINUTES = 5;

export function forwardableMessage(message: CommunicationMessage) {
  return !message.deletedAt && !NON_FORWARDABLE_TYPES.has(message.messageType);
}

export function canEditOrDelete(message: CommunicationMessage, currentUserId: string) {
  return Boolean(
    currentUserId &&
      !message.deletedAt &&
      message.senderUserId === currentUserId &&
      isWithinMinutes(message.createdAt, EDIT_DELETE_WINDOW_MINUTES),
  );
}

/** Text to copy for one or several messages, in transcript order. */
export function copyTextOf(
  messages: CommunicationMessage[],
  senderLabel: (message: CommunicationMessage) => string,
) {
  const withText = messages.filter((message) => !message.deletedAt && message.body?.trim());
  if (withText.length === 1) return withText[0]?.body?.trim() ?? '';
  return withText
    .map((message) => `${senderLabel(message)}: ${message.body?.trim() ?? ''}`)
    .join('\n');
}

/** The current user's reaction emoji on a message, if any (one reaction per user). */
export function ownReactionOf(message: CommunicationMessage, currentUserId: string) {
  const metadata = message.metadataJson;
  if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata)) return null;
  const reactions = (metadata as Record<string, unknown>).reactions;
  if (!Array.isArray(reactions)) return null;
  for (const item of reactions) {
    if (!item || typeof item !== 'object') continue;
    const record = item as Record<string, unknown>;
    if (record.userId === currentUserId && typeof record.emoji === 'string') return record.emoji;
  }
  return null;
}
