import { describe, expect, test } from 'bun:test';
import {
  attachmentKindOf,
  buildAttachmentMessage,
  formatFileSize,
  messageAttachments,
} from './attachment-message';

describe('attachment messages', () => {
  test('works out the kind from the content type or the name', () => {
    expect(attachmentKindOf('image/jpeg')).toBe('image');
    expect(attachmentKindOf('application/pdf', 'invoice.pdf')).toBe('file');
    expect(attachmentKindOf('', 'clip.MOV')).toBe('video');
    expect(attachmentKindOf(null, 'note.m4a')).toBe('audio');
  });

  test('builds the same metadata the web app sends', () => {
    const request = buildAttachmentMessage({
      threadId: 't1',
      file: { uri: 'content://x', name: 'photo.jpg', type: 'image/jpeg', size: 2048 },
      uploaded: {
        id: 'u1',
        url: 'https://files/photo.jpg',
        fileName: 'photo.jpg',
        contentType: 'image/jpeg',
        sizeBytes: 2048,
      },
      replyToMessageId: 'm9',
    });
    expect(request).toEqual({
      threadId: 't1',
      body: null,
      messageType: 'image',
      metadataJson: {
        url: 'https://files/photo.jpg',
        kind: 'image',
        name: 'photo.jpg',
        contentType: 'image/jpeg',
        sizeBytes: 2048,
        uploadId: 'u1',
      },
      replyToMessageId: 'm9',
    });
  });

  test('reads single and multiple attachments back', () => {
    expect(
      messageAttachments({
        messageType: 'file',
        metadataJson: { url: 'https://f/a.pdf', name: 'a.pdf', sizeBytes: 10 },
      }),
    ).toEqual([
      { kind: 'file', url: 'https://f/a.pdf', name: 'a.pdf', sizeBytes: 10, durationSec: null },
    ]);
    expect(
      messageAttachments({
        metadataJson: { attachments: [{ url: 'https://f/b.png' }, { nope: true }] },
      }),
    ).toEqual([
      { kind: 'image', url: 'https://f/b.png', name: 'b.png', sizeBytes: null, durationSec: null },
    ]);
    expect(messageAttachments({ metadataJson: { status: 'ended' } })).toEqual([]);
    expect(
      messageAttachments({ messageType: 'text', metadataJson: { url: 'https://meet/x' } }),
    ).toEqual([]);
  });

  test('carries a voice note length both ways', () => {
    const request = buildAttachmentMessage({
      threadId: 't1',
      file: {
        uri: 'file://v.m4a',
        name: 'voice-note.m4a',
        type: 'audio/mp4',
        size: 900,
        durationSec: 7,
      },
      uploaded: {
        id: 'u2',
        url: 'https://f/v.m4a',
        fileName: 'voice-note.m4a',
        contentType: 'audio/mp4',
        sizeBytes: 900,
      },
    });
    expect(request.messageType).toBe('audio');
    expect(request.metadataJson).toMatchObject({ recordingDurationSec: 7, durationSec: 7 });
    expect(messageAttachments(request)[0]).toMatchObject({ kind: 'audio', durationSec: 7 });
  });

  test('formats sizes', () => {
    expect(formatFileSize(512)).toBe('512 B');
    expect(formatFileSize(4096)).toBe('4 KB');
    expect(formatFileSize(3 * 1024 * 1024)).toBe('3.0 MB');
    expect(formatFileSize(null)).toBeNull();
  });
});
