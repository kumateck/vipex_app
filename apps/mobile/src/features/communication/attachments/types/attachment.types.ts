export type AttachmentKind = 'image' | 'video' | 'audio' | 'file';

/** A file chosen on the device, before it is uploaded. */
export type PickedFile = {
  uri: string;
  name: string;
  type: string;
  size: number | null;
  /** Length of a recorded voice note, in whole seconds. */
  durationSec?: number;
};

/** One file on its way into the conversation. */
export type AttachmentUpload = {
  id: string;
  name: string;
  kind: AttachmentKind;
  progress: number;
  state: 'uploading' | 'failed';
};

/** What the server returns from POST /v1/uploads/file (the fields the app uses). */
export type UploadedFile = {
  id: string;
  url: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
};

/** An attachment read back from a message's metadata. */
export type MessageAttachment = {
  kind: AttachmentKind;
  url: string;
  name: string;
  sizeBytes: number | null;
  /** Voice notes: recorded length in seconds, when known. */
  durationSec: number | null;
};
