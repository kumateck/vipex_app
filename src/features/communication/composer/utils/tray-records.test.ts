import { describe, expect, it } from 'bun:test';
import type { ComposerAttachment } from '../types/composer.types';
import { attachmentQueueReducer } from './attachment-queue';
import {
  TRAY_RECORD_MAX_AGE_MS,
  restorableRecords,
  restoredAttachment,
  toTrayRecord,
  traySignature,
} from './tray-records';

const file = new File(['x'], 'a.png', { type: 'image/png' });
const item = (patch: Partial<ComposerAttachment> = {}): ComposerAttachment => ({
  id: 'a1',
  threadId: 't1',
  file,
  kind: 'image',
  upload: 'uploading',
  progress: 45,
  error: null,
  uploaded: null,
  thumbnailUrl: null,
  durationSec: null,
  sendSeq: 2,
  reply: { replyToMessageId: 'm1', metadata: {} },
  ...patch,
});
const uploaded = {
  url: 'https://f/a.png',
  uploadId: 'u1',
  name: 'a.png',
  contentType: 'image/png',
  sizeBytes: 1,
};

describe('tray records', () => {
  it('restores unfinished uploads as pending and finished ones as ready, never as sending', () => {
    const pending = restoredAttachment(toTrayRecord(item(), 'me', 1));
    expect(pending).toMatchObject({ upload: 'pending', progress: 0, sendSeq: null, reply: null });
    const ready = restoredAttachment(toTrayRecord(item({ uploaded }), 'me', 1));
    expect(ready).toMatchObject({ upload: 'uploaded', progress: 100, uploaded });
  });

  it('only rewrites when the upload finishes, not on progress ticks', () => {
    expect(traySignature(item({ progress: 10 }))).toBe(traySignature(item({ progress: 90 })));
    expect(traySignature(item())).not.toBe(traySignature(item({ uploaded })));
  });

  it("keeps only this user's fresh records, oldest first", () => {
    const now = 10 * TRAY_RECORD_MAX_AGE_MS;
    const records = [
      toTrayRecord(item({ id: 'b' }), 'me', now - 10),
      toTrayRecord(item({ id: 'a' }), 'me', now - 20),
      toTrayRecord(item({ id: 'old' }), 'me', now - TRAY_RECORD_MAX_AGE_MS - 1),
      toTrayRecord(item({ id: 'other' }), 'someone', now),
    ];
    expect(restorableRecords(records, 'me', now).map((record) => record.id)).toEqual(['a', 'b']);
  });

  it('restores unknown ids before newer files and reset empties the tray', () => {
    const current = [item({ id: 'new' })];
    const next = attachmentQueueReducer(current, {
      type: 'restore',
      items: [item({ id: 'saved' }), item({ id: 'new' })],
    });
    expect(next.map((entry) => entry.id)).toEqual(['saved', 'new']);
    expect(attachmentQueueReducer(next, { type: 'reset' })).toEqual([]);
  });
});
