import type { ConversationMessage } from '../types/conversation.types';

function asRecord(input: unknown): Record<string, unknown> {
  return input && typeof input === 'object' ? (input as Record<string, unknown>) : {};
}

/** The id of the message this one replies to, from the column or older metadata forms. */
export function replyTargetId(message: ConversationMessage): string | null {
  const metadata = asRecord(message.metadataJson);
  const nested = asRecord(metadata.replyTo);
  const direct = (message as { replyToMessageId?: unknown }).replyToMessageId;
  for (const value of [direct, metadata.replyToMessageId, metadata.replyToId, nested.id]) {
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return null;
}
