import type {
  ComposerAttachment,
  ComposerAttachmentInput,
  ComposerReplyMetadata,
  UploadedAttachment,
} from '../types/composer.types';

export const MAX_TRAY_ATTACHMENTS = 10;

export type AttachmentQueueAction =
  | { type: 'add'; items: ComposerAttachmentInput[] }
  | { type: 'start'; id: string }
  | { type: 'progress'; id: string; progress: number; thumbnailUrl?: string | null }
  | { type: 'uploading'; id: string }
  | { type: 'uploaded'; id: string; uploaded: UploadedAttachment }
  | { type: 'failed'; id: string; error: string }
  | { type: 'retry'; id: string }
  | { type: 'remove'; id: string }
  | { type: 'restore'; items: ComposerAttachment[] }
  | { type: 'reset' }
  | { type: 'request-send'; threadId: string; reply: ComposerReplyMetadata | null };

function newAttachment(input: ComposerAttachmentInput): ComposerAttachment {
  return {
    id: input.id,
    threadId: input.threadId,
    file: input.file,
    kind: input.kind,
    upload: 'pending',
    progress: 0,
    error: null,
    uploaded: null,
    thumbnailUrl: null,
    durationSec: input.durationSec ?? null,
    sendSeq: null,
    reply: null,
  };
}

function patch(
  items: readonly ComposerAttachment[],
  id: string,
  update: (item: ComposerAttachment) => ComposerAttachment | null,
) {
  let changed = false;
  const next = items.map((item) => {
    if (item.id !== id) return item;
    const updated = update(item);
    if (updated && updated !== item) changed = true;
    return updated ?? item;
  });
  return changed ? next : items;
}

function nextSendSeq(items: readonly ComposerAttachment[]) {
  let max = 0;
  for (const item of items) if (item.sendSeq !== null && item.sendSeq > max) max = item.sendSeq;
  return max + 1;
}

/** The attachment queue for every thread, as a pure reducer (tested without a DOM). */
export function attachmentQueueReducer(
  items: readonly ComposerAttachment[],
  action: AttachmentQueueAction,
): readonly ComposerAttachment[] {
  switch (action.type) {
    case 'add': {
      const known = new Set(items.map((item) => item.id));
      const fresh = action.items.filter((item) => !known.has(item.id)).map(newAttachment);
      return fresh.length ? [...items, ...fresh] : items;
    }
    case 'start':
      return patch(items, action.id, (item) =>
        item.upload === 'pending' ? { ...item, upload: 'reading', progress: 0, error: null } : null,
      );
    case 'progress':
      return patch(items, action.id, (item) => ({
        ...item,
        progress: Math.max(item.progress, Math.min(100, Math.round(action.progress))),
        thumbnailUrl: action.thumbnailUrl ?? item.thumbnailUrl,
      }));
    case 'uploading':
      return patch(items, action.id, (item) =>
        item.upload === 'reading' ? { ...item, upload: 'uploading' } : null,
      );
    case 'uploaded':
      return patch(items, action.id, (item) => ({
        ...item,
        upload: 'uploaded',
        progress: 100,
        uploaded: action.uploaded,
        error: null,
      }));
    case 'failed':
      return patch(items, action.id, (item) => ({
        ...item,
        upload: 'failed',
        error: action.error,
      }));
    case 'retry':
      return patch(items, action.id, (item) =>
        item.upload === 'failed' ? { ...item, upload: 'pending', progress: 0, error: null } : null,
      );
    case 'remove': {
      const next = items.filter((item) => item.id !== action.id);
      return next.length === items.length ? items : next;
    }
    case 'restore': {
      // Files saved before a reload come back after anything added since, unknown ids only.
      const known = new Set(items.map((item) => item.id));
      const fresh = action.items.filter((item) => !known.has(item.id));
      return fresh.length ? [...fresh, ...items] : items;
    }
    case 'reset':
      return items.length ? [] : items;
    case 'request-send': {
      let seq = nextSendSeq(items);
      let reply = action.reply;
      let changed = false;
      const next = items.map((item) => {
        if (item.threadId !== action.threadId || item.sendSeq !== null) return item;
        changed = true;
        const requested = { ...item, sendSeq: seq, reply };
        seq += 1;
        reply = null;
        return requested;
      });
      return changed ? next : items;
    }
  }
}

export function threadAttachments(items: readonly ComposerAttachment[], threadId: string) {
  return items.filter((item) => item.threadId === threadId);
}

/** Attachments that still count towards a send (failed ones wait for retry or removal). */
export function hasSendableAttachments(items: readonly ComposerAttachment[], threadId: string) {
  return items.some(
    (item) => item.threadId === threadId && item.sendSeq === null && item.upload !== 'failed',
  );
}

/**
 * The next requested attachment of a thread that may become a message now, keeping the
 * order Send was pressed in: an earlier file still uploading holds the later ones back, and
 * a failed file is skipped so it cannot block the rest.
 */
export function nextAttachmentToSend(
  items: readonly ComposerAttachment[],
  threadId: string,
): ComposerAttachment | null {
  const requested = items
    .filter((item) => item.threadId === threadId && item.sendSeq !== null)
    .toSorted((a, b) => (a.sendSeq ?? 0) - (b.sendSeq ?? 0));
  for (const item of requested) {
    if (item.upload === 'failed') continue;
    return item.upload === 'uploaded' ? item : null;
  }
  return null;
}

export function threadsWithRequestedSends(items: readonly ComposerAttachment[]) {
  return [...new Set(items.filter((item) => item.sendSeq !== null).map((item) => item.threadId))];
}
