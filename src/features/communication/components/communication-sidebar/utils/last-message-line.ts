import type { CommunicationThreadLastMessage } from '../../../api/communication.types';

const TYPE_LABEL: Record<string, string> = {
  call: 'Call',
  meeting: 'Meeting',
  system: 'Update',
};

/**
 * Row preview of the newest message: "You: …" for your own, "Name: …" in groups,
 * a label for calls and attachments, null when the thread has no messages.
 */
export function lastMessageLine(
  last: CommunicationThreadLastMessage | null | undefined,
  options: { currentUserId: string | null; senderName?: (userId: string) => string | undefined },
) {
  if (!last) return null;
  const text = last.deleted
    ? 'Message deleted'
    : (last.preview ?? TYPE_LABEL[last.messageType] ?? 'Attachment');
  if (last.messageType === 'system' || !last.senderUserId) return text;
  if (last.senderUserId === options.currentUserId) return `You: ${text}`;
  const name = options.senderName?.(last.senderUserId)?.split(/\s+/)[0];
  return name ? `${name}: ${text}` : text;
}
