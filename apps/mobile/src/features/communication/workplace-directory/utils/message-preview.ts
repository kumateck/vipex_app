import type { CommunicationThreadLastMessage } from '@mobile/types/communication';

const TYPE_LABELS: Record<string, string> = {
  image: 'Photo',
  video: 'Video',
  audio: 'Voice note',
  file: 'File',
  call: 'Call',
  meeting: 'Meeting invitation',
  link: 'Link',
};

/** The row preview: "You: …" for your own messages, a label for media, deleted notice. */
export function messagePreview(
  last: CommunicationThreadLastMessage | null | undefined,
  options: { currentUserId: string | null; senderName?: string | null; isGroup: boolean },
): string {
  if (!last) return '';
  if (last.deleted) return 'This message was deleted';
  const text = last.preview?.trim() || TYPE_LABELS[last.messageType] || 'Message';
  if (last.senderUserId && last.senderUserId === options.currentUserId) return `You: ${text}`;
  if (options.isGroup && options.senderName)
    return `${options.senderName.split(/\s+/)[0]}: ${text}`;
  return text;
}
