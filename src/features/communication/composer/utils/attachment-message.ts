import type { ComposerAttachment } from '../types/composer.types';

export type AttachmentMessageRequest = {
  threadId: string;
  body: string | null;
  messageType: string;
  metadataJson: Record<string, unknown>;
  replyToMessageId: string | null;
};

/** The create-message request for one uploaded attachment (same metadata as before v2). */
export function buildAttachmentMessage(item: ComposerAttachment): AttachmentMessageRequest {
  const uploaded = item.uploaded;
  return {
    threadId: item.threadId,
    body: null,
    messageType: item.kind,
    metadataJson: {
      ...(item.reply?.metadata ?? {}),
      url: uploaded?.url ?? '',
      kind: item.kind,
      name: uploaded?.name ?? item.file.name,
      contentType: uploaded?.contentType ?? item.file.type,
      sizeBytes: uploaded?.sizeBytes ?? item.file.size,
      uploadId: uploaded?.uploadId ?? null,
      ...(item.kind === 'video' && item.thumbnailUrl ? { thumbnailUrl: item.thumbnailUrl } : {}),
      ...(item.durationSec !== null
        ? { recordingDurationSec: item.durationSec, durationSec: item.durationSec }
        : {}),
    },
    replyToMessageId: item.reply?.replyToMessageId ?? null,
  };
}
