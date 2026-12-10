import type { AttachmentKind } from '../types/composer.types';

/** The server rejects uploads above 10 MB (`src/server/services/storage/minio.ts`). */
export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;

export const ATTACHMENT_ACCEPT =
  'image/png,image/jpeg,image/webp,video/mp4,video/webm,audio/mpeg,audio/mp4,audio/wav,audio/webm,audio/ogg,.pdf,.txt,.zip,.doc,.docx,.xls,.xlsx';

export const ALLOWED_ATTACHMENT_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'video/mp4',
  'video/webm',
  'audio/mpeg',
  'audio/mp4',
  'audio/wav',
  'audio/webm',
  'audio/ogg',
  'application/pdf',
  'text/plain',
  'application/zip',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
]);

const PREVIEWABLE_IMAGE = /^image\/(png|jpe?g|webp)$/i;

export function baseMimeType(type: string) {
  return type.split(';')[0]?.trim().toLowerCase() ?? '';
}

export function attachmentKindOf(type: string): AttachmentKind {
  const mime = baseMimeType(type);
  if (mime.startsWith('image/')) return 'image';
  if (mime.startsWith('video/')) return 'video';
  if (mime.startsWith('audio/')) return 'audio';
  return 'file';
}

export function isPreviewableImage(file: { type: string }) {
  return PREVIEWABLE_IMAGE.test(baseMimeType(file.type));
}

/** Why a file cannot be attached, or null when it can. */
export function attachmentProblem(file: { name: string; type: string; size: number }) {
  if (!ALLOWED_ATTACHMENT_TYPES.has(baseMimeType(file.type))) {
    return `${file.name}: this file type cannot be sent. Use images, audio, video, PDF, TXT, ZIP, Word or Excel files.`;
  }
  if (file.size > MAX_ATTACHMENT_BYTES) return `${file.name} is larger than 10 MB.`;
  if (file.size === 0) return `${file.name} is empty.`;
  return null;
}

/** Splits picked files into those that fit the tray and the messages for the rest. */
export function partitionAttachments<T extends { name: string; type: string; size: number }>(
  files: readonly T[],
  room: number,
) {
  const accepted: T[] = [];
  const problems: string[] = [];
  for (const file of files) {
    const problem = attachmentProblem(file);
    if (problem) problems.push(problem);
    else if (accepted.length < room) accepted.push(file);
    else problems.push(`${file.name}: up to 10 files can be sent at once.`);
  }
  return { accepted, problems };
}

export function formatFileSize(sizeBytes: number) {
  if (sizeBytes < 1024) return `${sizeBytes} B`;
  const kb = sizeBytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

type OfferedTransfer = {
  types: ArrayLike<string> | readonly string[];
  getData: (format: string) => string;
  items?: ArrayLike<{ kind: string }>;
};

export function transferHasFiles(data: OfferedTransfer) {
  return (
    Array.from(data.types).includes('Files') ||
    Array.from(data.items ?? []).some((item) => item.kind === 'file')
  );
}

/** Clipboard files are taken only when no plain text came with them, so text paste is unchanged. */
export function pasteCarriesFiles(data: OfferedTransfer) {
  return transferHasFiles(data) && !data.getData('text/plain');
}

export function attachedAnnouncement(count: number) {
  return count === 1 ? '1 file added to the message' : `${count} files added to the message`;
}
