export type AttachmentKind = 'image' | 'video' | 'audio' | 'file';

/** Where one picked file is on its way to becoming a message. */
export type AttachmentUploadState = 'pending' | 'reading' | 'uploading' | 'uploaded' | 'failed';

export type UploadedAttachment = {
  url: string;
  uploadId: string;
  name: string;
  contentType: string;
  sizeBytes: number;
};

/** Reply details carried by the first message of a send, when it has no text. */
export type ComposerReplyMetadata = {
  replyToMessageId: string;
  metadata: Record<string, unknown>;
};

export type ComposerAttachment = {
  /** Stable key, also used as the idempotent client message ID when it is sent. */
  id: string;
  threadId: string;
  file: File;
  kind: AttachmentKind;
  upload: AttachmentUploadState;
  /** 0–100: share of the file's bytes sent to the server. */
  progress: number;
  error: string | null;
  uploaded: UploadedAttachment | null;
  thumbnailUrl: string | null;
  durationSec: number | null;
  /** Order in which Send was pressed for this file; null while it only waits in the tray. */
  sendSeq: number | null;
  reply: ComposerReplyMetadata | null;
};

export type ComposerAttachmentInput = {
  id: string;
  threadId: string;
  file: File;
  kind: AttachmentKind;
  durationSec?: number | null;
};

export type ComposerKeyAction =
  | 'mention-next'
  | 'mention-previous'
  | 'mention-pick'
  | 'mention-dismiss'
  | 'cancel-context'
  | 'send'
  | 'none';

export type RecordingPhase =
  | 'idle'
  | 'requesting'
  | 'recording'
  | 'paused'
  | 'stopping'
  | 'review'
  | 'error';
