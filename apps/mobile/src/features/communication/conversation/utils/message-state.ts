import type { ConversationMessage, ReactionSummary, ReadState } from '../types/conversation.types';
import { isForwardable } from './forward';

/** The server allows editing and deleting your own message for 5 minutes. */
export const EDIT_WINDOW_MS = 5 * 60 * 1000;

function metadataOf(message: ConversationMessage): Record<string, unknown> {
  const value = message.metadataJson;
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function idList(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string')
    : [];
}

export function isDeleted(message: ConversationMessage) {
  return Boolean(message.deletedAt);
}

export function isEdited(message: ConversationMessage) {
  return Boolean(message.editedAt) && !isDeleted(message);
}

export function isPinned(message: ConversationMessage) {
  return idList(metadataOf(message).pinnedByUserIds).length > 0;
}

export function isStarredBy(message: ConversationMessage, userId: string | null) {
  return Boolean(userId) && idList(metadataOf(message).starredByUserIds).includes(userId!);
}

/** Reactions grouped by emoji (one per person), most used first, with your own marked. */
export function reactionSummary(
  message: ConversationMessage,
  userId: string | null,
): ReactionSummary[] {
  const raw = metadataOf(message).reactions;
  if (!Array.isArray(raw)) return [];
  const byEmoji = new Map<string, ReactionSummary>();
  for (const item of raw) {
    const record = item && typeof item === 'object' ? (item as Record<string, unknown>) : null;
    const emoji = typeof record?.emoji === 'string' ? record.emoji.trim() : '';
    if (!emoji) continue;
    const entry = byEmoji.get(emoji) ?? { emoji, count: 0, mine: false };
    entry.count += 1;
    if (userId && record?.userId === userId) entry.mine = true;
    byEmoji.set(emoji, entry);
  }
  return [...byEmoji.values()].sort((a, b) => b.count - a.count);
}

export function myReaction(message: ConversationMessage, userId: string | null) {
  return reactionSummary(message, userId).find((item) => item.mine)?.emoji ?? null;
}

function isOwn(message: ConversationMessage, userId: string | null) {
  return Boolean(userId) && message.senderUserId === userId;
}

function withinEditWindow(message: ConversationMessage, now: number) {
  const created = message.createdAt ? Date.parse(message.createdAt) : NaN;
  return Number.isFinite(created) && now - created <= EDIT_WINDOW_MS;
}

/** What the long-press menu offers for a message. */
export function availableActions(
  message: ConversationMessage,
  userId: string | null,
  now = Date.now(),
) {
  const settled = !message._optimistic && !isDeleted(message);
  const text = (message.body ?? '').trim();
  const own = isOwn(message, userId);
  const editable = settled && own && withinEditWindow(message, now);
  return {
    react: settled,
    reply: settled,
    copy: settled && text.length > 0,
    pin: settled,
    star: settled,
    edit: editable && text.length > 0 && (message.messageType ?? 'text') === 'text',
    delete: editable,
    report: settled && !own && Boolean(message.senderUserId),
    forward: isForwardable(message),
    select: settled,
  };
}

/** Read ticks for your own messages: read once anyone else has read up to it. */
export function readStatus(
  message: ConversationMessage,
  readStates: ReadState[],
  userId: string | null,
): 'sending' | 'failed' | 'sent' | 'read' {
  if (message._failed) return 'failed';
  if (message._optimistic) return 'sending';
  const created = message.createdAt ? Date.parse(message.createdAt) : NaN;
  if (!Number.isFinite(created)) return 'sent';
  const read = readStates.some((state) => {
    if (state.userId === userId || !state.lastReadMessageAt) return false;
    return Date.parse(state.lastReadMessageAt) >= created;
  });
  return read ? 'read' : 'sent';
}

/** The most recently sent pinned message, for the bar above the conversation. */
export function latestPinned(messages: ConversationMessage[]) {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const message = messages[i]!;
    if (isPinned(message) && !isDeleted(message)) return message;
  }
  return null;
}
