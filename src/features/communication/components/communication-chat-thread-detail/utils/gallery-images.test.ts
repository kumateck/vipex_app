import { describe, expect, test } from 'bun:test';
import type { CommunicationMessage } from '../../../api/communication.api';
import { galleryImages } from './gallery-images';

const message = (id: string, attachments: unknown[], deletedAt: string | null = null) =>
  ({
    id,
    messageType: 'image',
    body: null,
    senderUserId: 'u1',
    createdAt: '2026-12-07T10:00:00.000Z',
    deletedAt,
    metadataJson: { attachments },
  }) as unknown as CommunicationMessage;

describe('galleryImages', () => {
  test('collects images in order and skips files and deleted messages', () => {
    const images = galleryImages([
      message('m1', [
        { kind: 'image', url: 'a.png', label: 'a.png' },
        { kind: 'file', url: 'b.pdf' },
      ]),
      message('m2', [{ kind: 'image', url: 'c.png' }], '2026-12-07T11:00:00.000Z'),
      message('m3', [{ kind: 'image', url: 'd.png' }]),
    ]);
    expect(images.map((image) => image.url)).toEqual(['a.png', 'd.png']);
    expect(images[1]?.name).toBe('Image');
  });
});
