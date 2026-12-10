import type { AttachmentKind } from '../types/attachment.types';

export function attachmentIcon(kind: AttachmentKind) {
  if (kind === 'image') return 'image-outline';
  if (kind === 'video') return 'videocam-outline';
  if (kind === 'audio') return 'musical-notes-outline';
  return 'document-outline';
}
