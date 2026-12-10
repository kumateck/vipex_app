import type { CommunicationMessage } from '../../../api/communication.api';
import { extractMediaAttachments } from './communication-chat-thread-detail-media';

export type GalleryImage = {
  key: string;
  url: string;
  name: string;
  messageId: string;
  senderUserId: string | null;
  sentAt: string | null;
};

/** Every image in the loaded transcript, oldest first, for the previous/next viewer. */
export function galleryImages(messages: CommunicationMessage[]): GalleryImage[] {
  const images: GalleryImage[] = [];
  for (const message of messages) {
    if (message.deletedAt) continue;
    extractMediaAttachments(message).forEach((attachment, index) => {
      if (attachment.kind !== 'image') return;
      images.push({
        key: `${message.id}:${index}`,
        url: attachment.url,
        name: attachment.label?.trim() || 'Image',
        messageId: message.id,
        senderUserId: message.senderUserId,
        sentAt: message.createdAt,
      });
    });
  }
  return images;
}
