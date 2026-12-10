import type {
  AttachmentKind,
  MessageAttachment,
  PickedFile,
  UploadedFile,
} from '../types/attachment.types';

export const MAX_ATTACHMENTS_PER_PICK = 10;

/** The server's limit for one file (`POST /v1/uploads/file`, 10 MB). */
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

/** Files the server would refuse for size; a file of unknown size is left to the server. */
export function isTooLarge(file: { size: number | null }) {
  return file.size !== null && file.size > MAX_UPLOAD_BYTES;
}

const ATTACHMENT_TYPES = new Set(['image', 'video', 'audio', 'file']);

export function attachmentKindOf(
  contentType: string | null | undefined,
  name = '',
): AttachmentKind {
  const type = (contentType ?? '').toLowerCase();
  if (type.startsWith('image/')) return 'image';
  if (type.startsWith('video/')) return 'video';
  if (type.startsWith('audio/')) return 'audio';
  const lower = name.toLowerCase();
  if (/\.(jpe?g|png|gif|webp|heic|bmp|avif)$/.test(lower)) return 'image';
  if (/\.(mp4|mov|m4v|webm|3gp)$/.test(lower)) return 'video';
  if (/\.(mp3|m4a|aac|wav|ogg|oga|flac)$/.test(lower)) return 'audio';
  return 'file';
}

/** The create-message request for one uploaded file; the same metadata the web app sends. */
export function buildAttachmentMessage(input: {
  threadId: string;
  file: PickedFile;
  uploaded: UploadedFile;
  replyMetadata?: Record<string, unknown> | null;
  replyToMessageId?: string | null;
}) {
  const contentType = input.uploaded.contentType || input.file.type;
  const name = input.uploaded.fileName || input.file.name;
  const kind = attachmentKindOf(contentType, name);
  return {
    threadId: input.threadId,
    body: null,
    messageType: kind,
    metadataJson: {
      ...(input.replyMetadata ?? {}),
      url: input.uploaded.url,
      kind,
      name,
      contentType,
      sizeBytes: input.uploaded.sizeBytes ?? input.file.size,
      uploadId: input.uploaded.id ?? null,
      ...(typeof input.file.durationSec === 'number'
        ? { recordingDurationSec: input.file.durationSec, durationSec: input.file.durationSec }
        : {}),
    },
    replyToMessageId: input.replyToMessageId ?? null,
  };
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function text(value: unknown) {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

function toAttachment(record: Record<string, unknown>, fallbackType: string | null) {
  const url = text(record.url) ?? text(record.src) ?? text(record.href) ?? text(record.fileUrl);
  if (!url) return null;
  const name = text(record.name) ?? text(record.filename) ?? url.split('/').pop() ?? 'File';
  const kindHint =
    text(record.kind) ?? text(record.contentType) ?? text(record.mimeType) ?? fallbackType;
  const kind =
    kindHint === 'image' || kindHint === 'video' || kindHint === 'audio' || kindHint === 'file'
      ? kindHint
      : attachmentKindOf(kindHint, name);
  const size = typeof record.sizeBytes === 'number' ? record.sizeBytes : null;
  const duration = [record.recordingDurationSec, record.durationSec].find(
    (value): value is number => typeof value === 'number' && Number.isFinite(value),
  );
  return {
    kind,
    url,
    name,
    sizeBytes: size,
    durationSec: duration ?? null,
  } satisfies MessageAttachment;
}

/** Attachments in a message: `metadata.attachments[]` or the single-file `metadata.url` form. */
export function messageAttachments(message: {
  messageType?: string | null;
  metadataJson?: unknown;
}): MessageAttachment[] {
  const metadata = asRecord(message.metadataJson);
  if (!metadata) return [];
  if (Array.isArray(metadata.attachments)) {
    const list = metadata.attachments
      .map((item) => asRecord(item))
      .map((item) => (item ? toAttachment(item, null) : null))
      .filter((item): item is MessageAttachment => item !== null);
    if (list.length) return list;
  }
  // The single-file form only counts for attachment messages, not links in other metadata.
  const type = text(message.messageType)?.toLowerCase() ?? null;
  if (!ATTACHMENT_TYPES.has(type ?? '') && !ATTACHMENT_TYPES.has(text(metadata.kind) ?? ''))
    return [];
  const single = toAttachment(metadata, type);
  return single ? [single] : [];
}

export function formatFileSize(bytes: number | null) {
  if (bytes === null || !Number.isFinite(bytes)) return null;
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
