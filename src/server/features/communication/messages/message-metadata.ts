import type { CommunicationMessagesItem } from './dto';

export type MessageFlag = 'pinnedByUserIds' | 'starredByUserIds';

/** Per-user and per-thread keys that must not travel with a forwarded copy. */
const NON_FORWARDABLE_KEYS = [
  'pinnedByUserIds',
  'starredByUserIds',
  'reactions',
  'mentionedUserIds',
  'mentionAll',
  'replyTo',
  'replyToMessageId',
  'replyPreview',
  'forwardedFrom',
] as const;

/** Message types that describe a live event in their own thread and cannot be forwarded. */
const NON_FORWARDABLE_TYPES = new Set(['call', 'meeting', 'meeting_reminder', 'system']);

export const MAX_FORWARD_TARGETS = 10;
export const MAX_FLAGGED_MESSAGES = 100;

export function asMetadataRecord(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  return value as Record<string, unknown>;
}

function readUserIds(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === 'string' && item.length > 0);
}

/** Adds or removes the actor from a per-user flag list without touching other keys. */
export function applyMessageFlag(
  metadata: unknown,
  flag: MessageFlag,
  userId: string,
  enabled: boolean,
): Record<string, unknown> {
  const record = asMetadataRecord(metadata);
  const users = new Set(readUserIds(record[flag]));
  if (enabled) users.add(userId);
  else users.delete(userId);
  return { ...record, [flag]: [...users] };
}

/** Group chats share pins: one member pins for everyone and any member can unpin for everyone. */
export function sharesPins(threadType: string | null | undefined) {
  return threadType === 'group';
}

/**
 * Applies a pin or star. In a shared-pin thread, pinning records the actor and unpinning
 * clears every pin, so the message is unpinned for all members. Stars stay personal.
 */
export function applyThreadMessageFlag(
  metadata: unknown,
  flag: MessageFlag,
  userId: string,
  enabled: boolean,
  threadType: string | null | undefined,
): Record<string, unknown> {
  if (flag !== 'pinnedByUserIds' || !sharesPins(threadType) || enabled) {
    return applyMessageFlag(metadata, flag, userId, enabled);
  }
  return { ...asMetadataRecord(metadata), pinnedByUserIds: [] };
}

/** Mentions only work in group-style threads: a direct chat drops them, so nobody is notified. */
export function withoutDirectMentions<T>(metadata: T, threadType: string | null | undefined): T {
  if (
    threadType !== 'direct' ||
    !metadata ||
    typeof metadata !== 'object' ||
    Array.isArray(metadata)
  )
    return metadata;
  const record = metadata as Record<string, unknown>;
  if (!('mentionAll' in record) && !('mentionedUserIds' in record)) return metadata;
  const { mentionAll: _all, mentionedUserIds: _ids, ...rest } = record;
  return rest as T;
}

export function hasMessageFlag(metadata: unknown, flag: MessageFlag, userId: string): boolean {
  return readUserIds(asMetadataRecord(metadata)[flag]).includes(userId);
}

type ReactionEntry = { emoji: string; userId: string | null };

function readReactions(value: unknown): ReactionEntry[] {
  if (!Array.isArray(value)) return [];
  const entries: ReactionEntry[] = [];
  for (const item of value) {
    if (typeof item === 'string') {
      const emoji = item.trim();
      if (emoji) entries.push({ emoji, userId: null });
      continue;
    }
    const record = asMetadataRecord(item);
    const emoji = typeof record.emoji === 'string' ? record.emoji.trim() : '';
    if (!emoji) continue;
    const userId = typeof record.userId === 'string' && record.userId ? record.userId : null;
    entries.push({ emoji, userId });
  }
  return entries;
}

/** One reaction per user: a new emoji replaces the user's previous one; disabling removes it. */
export function applyMessageReaction(
  metadata: unknown,
  userId: string,
  emoji: string,
  enabled: boolean,
): Record<string, unknown> {
  const record = asMetadataRecord(metadata);
  const others = readReactions(record.reactions).filter((item) => item.userId !== userId);
  const reactions = enabled ? [...others, { emoji, userId }] : others;
  return { ...record, reactions };
}

export function forwardRejectionReason(message: CommunicationMessagesItem): string | null {
  if (message.deletedAt) return 'Deleted messages cannot be forwarded';
  if (NON_FORWARDABLE_TYPES.has(message.messageType)) {
    return 'Call and meeting messages cannot be forwarded';
  }
  if (!message.body && !Object.keys(asMetadataRecord(message.metadataJson)).length) {
    return 'This message has no content to forward';
  }
  return null;
}

/** Copies the content of a message for another thread and records where it came from. */
export function buildForwardedMetadata(
  message: CommunicationMessagesItem,
): Record<string, unknown> {
  const source = { ...asMetadataRecord(message.metadataJson) };
  for (const key of NON_FORWARDABLE_KEYS) delete source[key];
  return {
    ...source,
    forwardedFrom: {
      messageId: message.id,
      threadId: message.threadId,
      senderUserId: message.senderUserId,
      createdAt: message.createdAt,
    },
  };
}

export function uniqueForwardTargets(threadIds: string[]) {
  return [...new Set(threadIds.map((id) => id.trim()).filter(Boolean))];
}
