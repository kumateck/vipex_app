import type {
  AttachmentKind,
  ComposerAttachment,
  UploadedAttachment,
} from '../types/composer.types';

/** How long a file may wait in a saved tray before it is dropped on the next load. */
export const TRAY_RECORD_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

/** What survives a reload: the file and anything already uploaded, never send state. */
export type TrayRecord = {
  id: string;
  userId: string;
  threadId: string;
  file: File;
  kind: AttachmentKind;
  durationSec: number | null;
  uploaded: UploadedAttachment | null;
  thumbnailUrl: string | null;
  savedAt: number;
};

export function toTrayRecord(
  item: ComposerAttachment,
  userId: string,
  savedAt: number,
): TrayRecord {
  return {
    id: item.id,
    userId,
    threadId: item.threadId,
    file: item.file,
    kind: item.kind,
    durationSec: item.durationSec,
    uploaded: item.uploaded,
    thumbnailUrl: item.thumbnailUrl,
    savedAt,
  };
}

/** Changes worth writing again: progress ticks are not, finishing an upload is. */
export function traySignature(item: ComposerAttachment) {
  return `${item.threadId}|${item.uploaded?.url ?? ''}|${item.thumbnailUrl ? 1 : 0}`;
}

/** A saved file back in the tray: uploaded ones are ready, others upload again. */
export function restoredAttachment(record: TrayRecord): ComposerAttachment {
  return {
    id: record.id,
    threadId: record.threadId,
    file: record.file,
    kind: record.kind,
    upload: record.uploaded ? 'uploaded' : 'pending',
    progress: record.uploaded ? 100 : 0,
    error: null,
    uploaded: record.uploaded,
    thumbnailUrl: record.thumbnailUrl,
    durationSec: record.durationSec,
    sendSeq: null,
    reply: null,
  };
}

/** Records of this user that are still fresh, oldest first (the order they were added). */
export function restorableRecords(records: TrayRecord[], userId: string, now: number) {
  return records
    .filter((record) => record.userId === userId && now - record.savedAt <= TRAY_RECORD_MAX_AGE_MS)
    .toSorted((a, b) => a.savedAt - b.savedAt);
}
