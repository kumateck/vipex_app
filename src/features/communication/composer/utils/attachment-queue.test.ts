import { describe, expect, it } from 'bun:test';
import type { ComposerAttachment } from '../types/composer.types';
import { buildAttachmentMessage } from './attachment-message';
import { attachmentKindOf, attachmentProblem, partitionAttachments } from './attachment-files';
import {
  attachmentQueueReducer as reduce,
  hasSendableAttachments,
  nextAttachmentToSend,
} from './attachment-queue';

const file = (name: string, type = 'image/png', size = 10) =>
  new File([new Uint8Array(size)], name, { type });

const uploaded = (name: string) => ({
  url: `https://files/${name}`,
  uploadId: `up-${name}`,
  name,
  contentType: 'image/png',
  sizeBytes: 10,
});

function queue(...names: string[]) {
  return reduce([], {
    type: 'add',
    items: names.map((name) => ({ id: name, threadId: 't1', file: file(name), kind: 'image' })),
  });
}

describe('attachment queue', () => {
  it('adds files in order with stable ids and ignores duplicates', () => {
    const items = queue('a', 'b');
    expect(items.map((item) => item.id)).toEqual(['a', 'b']);
    expect(items[0]?.upload).toBe('pending');
    const again = reduce(items, {
      type: 'add',
      items: [{ id: 'a', threadId: 't1', file: file('a'), kind: 'image' }],
    });
    expect(again).toBe(items);
  });

  it('moves a file through reading, uploading, uploaded with monotonic progress', () => {
    let items = queue('a');
    items = reduce(items, { type: 'start', id: 'a' });
    expect(items[0]?.upload).toBe('reading');
    items = reduce(items, { type: 'progress', id: 'a', progress: 40 });
    items = reduce(items, { type: 'progress', id: 'a', progress: 20 });
    expect(items[0]?.progress).toBe(40);
    items = reduce(items, { type: 'uploading', id: 'a' });
    items = reduce(items, { type: 'uploaded', id: 'a', uploaded: uploaded('a') });
    expect(items[0]?.upload).toBe('uploaded');
    expect(items[0]?.progress).toBe(100);
  });

  it('only claims a pending file once (double effects cannot start it twice)', () => {
    let items = reduce(queue('a'), { type: 'start', id: 'a' });
    const second = reduce(items, { type: 'start', id: 'a' });
    expect(second).toBe(items);
    items = reduce(items, { type: 'failed', id: 'a', error: 'Network' });
    expect(items[0]?.upload).toBe('failed');
    items = reduce(items, { type: 'retry', id: 'a' });
    expect(items[0]).toMatchObject({ upload: 'pending', progress: 0, error: null });
  });

  it('removes a file', () => {
    expect(reduce(queue('a', 'b'), { type: 'remove', id: 'a' }).map((i) => i.id)).toEqual(['b']);
  });

  it('numbers a send in tray order and gives the reply to the first file only', () => {
    const reply = { replyToMessageId: 'm1', metadata: { replyToBody: 'hi' } };
    const items = reduce(queue('a', 'b'), { type: 'request-send', threadId: 't1', reply });
    expect(items.map((item) => item.sendSeq)).toEqual([1, 2]);
    expect(items[0]?.reply).toEqual(reply);
    expect(items[1]?.reply).toBeNull();
    expect(hasSendableAttachments(items, 't1')).toBe(false);
  });

  it('sends in order: a slower earlier file holds later ones back, a failed one is skipped', () => {
    let items = reduce(queue('a', 'b', 'c'), { type: 'request-send', threadId: 't1', reply: null });
    items = reduce(items, { type: 'uploaded', id: 'b', uploaded: uploaded('b') });
    expect(nextAttachmentToSend(items, 't1')).toBeNull();
    items = reduce(items, { type: 'failed', id: 'a', error: 'Too big' });
    expect(nextAttachmentToSend(items, 't1')?.id).toBe('b');
    items = reduce(items, { type: 'remove', id: 'b' });
    expect(nextAttachmentToSend(items, 't1')).toBeNull();
    items = reduce(items, { type: 'uploaded', id: 'c', uploaded: uploaded('c') });
    expect(nextAttachmentToSend(items, 't1')?.id).toBe('c');
  });

  it('keeps threads apart', () => {
    const items = reduce(queue('a'), { type: 'request-send', threadId: 'other', reply: null });
    expect(items[0]?.sendSeq).toBeNull();
    expect(hasSendableAttachments(items, 't1')).toBe(true);
    expect(hasSendableAttachments(items, 'other')).toBe(false);
  });

  it('builds the message with upload metadata, reply and voice duration', () => {
    const item: ComposerAttachment = {
      ...queue('voice.webm')[0]!,
      kind: 'audio',
      upload: 'uploaded',
      uploaded: uploaded('voice.webm'),
      durationSec: 7,
      reply: { replyToMessageId: 'm1', metadata: { replyToBody: 'hi' } },
    };
    const message = buildAttachmentMessage(item);
    expect(message).toMatchObject({ threadId: 't1', messageType: 'audio', replyToMessageId: 'm1' });
    expect(message.metadataJson).toMatchObject({
      url: 'https://files/voice.webm',
      uploadId: 'up-voice.webm',
      durationSec: 7,
      recordingDurationSec: 7,
      replyToBody: 'hi',
    });
  });
});

describe('attachment files', () => {
  it('maps mime types to kinds', () => {
    expect(attachmentKindOf('image/webp')).toBe('image');
    expect(attachmentKindOf('audio/webm;codecs=opus')).toBe('audio');
    expect(attachmentKindOf('application/pdf')).toBe('file');
  });

  it('rejects unsupported, empty and oversized files and caps the tray', () => {
    expect(attachmentProblem(file('x.exe', 'application/x-msdownload'))).toContain(
      'cannot be sent',
    );
    expect(
      attachmentProblem({ name: 'big.png', type: 'image/png', size: 11 * 1024 * 1024 }),
    ).toContain('10 MB');
    expect(attachmentProblem(file('empty.png', 'image/png', 0))).toContain('empty');
    const { accepted, problems } = partitionAttachments([file('a'), file('b'), file('c')], 2);
    expect(accepted.map((f) => f.name)).toEqual(['a', 'b']);
    expect(problems).toHaveLength(1);
  });
});
