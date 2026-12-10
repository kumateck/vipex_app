import { messageAttachments } from '@mobile/features/communication/attachments/utils/attachment-message';
import type { GalleryImage } from '../types/image-viewer.types';

type GalleryMessage = {
  id: string;
  createdAt?: string | null;
  deletedAt?: string | null;
  messageType?: string | null;
  metadataJson?: unknown;
  senderUserId?: string | null;
};

/**
 * Every picture in the loaded conversation, oldest first, so swiping left goes forward in time.
 * Deleted messages are left out.
 */
export function galleryImages<M extends GalleryMessage>(
  messages: readonly M[],
  senderName: (message: M) => string,
  /** Turns a stored path into an address the phone can load. */
  resolve: (url: string) => string,
): GalleryImage[] {
  const ordered = [...messages].sort(
    (a, b) => Date.parse(a.createdAt ?? '') - Date.parse(b.createdAt ?? ''),
  );
  const images: GalleryImage[] = [];
  for (const message of ordered) {
    if (message.deletedAt) continue;
    messageAttachments(message).forEach((item, index) => {
      if (item.kind !== 'image' || !item.url) return;
      images.push({
        key: `${message.id}:${index}`,
        url: resolve(item.url),
        name: item.name,
        sizeBytes: item.sizeBytes,
        senderName: senderName(message),
        sentAt: message.createdAt ?? null,
        messageId: message.id,
      });
    });
  }
  return images;
}

/** Where the tapped picture is in the gallery; the first one when it is not found. */
export function galleryIndexOf(images: readonly GalleryImage[], url: string) {
  return Math.max(
    0,
    images.findIndex((image) => image.url === url),
  );
}

const UNSAFE = /[\\/:*?"<>|]+/g;

/** Drops control characters, which file systems refuse. */
function printable(text: string) {
  return [...text].filter((char) => char.charCodeAt(0) >= 32).join('');
}
const EXTENSION = /\.(jpe?g|png|gif|webp|heic|heif|bmp)$/i;

/** A file name the phone accepts, keeping the picture's extension (".jpg" when unknown). */
export function safeImageFileName(name: string, url: string, now = Date.now()) {
  const cleaned = printable(name).replace(UNSAFE, '-').replace(/\s+/g, ' ').trim().slice(0, 80);
  const fromUrl = EXTENSION.exec(url.split('?')[0] ?? '')?.[0];
  const extension = EXTENSION.exec(cleaned)?.[0] ?? fromUrl ?? '.jpg';
  const base = (cleaned.replace(EXTENSION, '') || 'photo').replace(/^\.+/, '') || 'photo';
  return `${base}-${now}${extension.toLowerCase()}`;
}
