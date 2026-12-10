import type { CommunicationMessage } from '../../../api/communication.api';
import { extractMediaAttachments } from './communication-chat-thread-detail-media';

const KIND_LABEL = {
  image: 'Photo',
  video: 'Video',
  audio: 'Voice message',
  file: 'File',
} as const;

/** One-line summary of a message for pinned bars, lists and quotes. */
export function messagePreviewText(message: CommunicationMessage) {
  if (message.deletedAt) return 'This message was deleted';
  const body = message.body?.trim();
  if (body) return body.replace(/\s+/g, ' ');
  if (message.messageType === 'call') return 'Call';
  if (message.messageType === 'meeting') return 'Meeting';
  const attachment = extractMediaAttachments(message)[0];
  if (attachment) return attachment.label || KIND_LABEL[attachment.kind];
  return 'Message';
}
