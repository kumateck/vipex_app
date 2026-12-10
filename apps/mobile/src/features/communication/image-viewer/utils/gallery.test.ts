import { describe, expect, it } from 'bun:test';
import { galleryImages, galleryIndexOf, safeImageFileName } from './gallery';

const photo = (id: string, createdAt: string, extra: Record<string, unknown> = {}) => ({
  id,
  createdAt,
  messageType: 'image',
  metadataJson: { url: `/v1/uploads/object/${id}.jpg`, kind: 'image', name: `${id}.jpg`, ...extra },
  senderUserId: 'u1',
});

describe('galleryImages', () => {
  const resolve = (url: string) => `https://api.test${url}`;
  it('lists pictures oldest first with sender and time, skipping deleted and other files', () => {
    const images = galleryImages(
      [
        photo('b', '2026-12-07T10:00:00.000Z'),
        photo('a', '2026-12-07T09:00:00.000Z'),
        { ...photo('c', '2026-12-07T11:00:00.000Z'), deletedAt: '2026-12-07T11:01:00.000Z' },
        {
          id: 'f',
          createdAt: '2026-12-07T12:00:00.000Z',
          messageType: 'file',
          metadataJson: { url: '/x.pdf', kind: 'file', name: 'x.pdf' },
        },
        { id: 't', createdAt: '2026-12-07T12:00:00.000Z', messageType: 'text', metadataJson: null },
      ],
      () => 'Ama',
      resolve,
    );
    expect(images.map((image) => image.messageId)).toEqual(['a', 'b']);
    expect(images[0]).toMatchObject({
      url: 'https://api.test/v1/uploads/object/a.jpg',
      name: 'a.jpg',
      senderName: 'Ama',
      sentAt: '2026-12-07T09:00:00.000Z',
    });
  });

  it('includes every picture of a message with several', () => {
    const message = {
      id: 'm',
      createdAt: '2026-12-07T09:00:00.000Z',
      messageType: 'image',
      metadataJson: {
        attachments: [
          { url: '/1.png', kind: 'image', name: '1.png' },
          { url: '/2.png', kind: 'image', name: '2.png' },
        ],
      },
    };
    expect(
      galleryImages(
        [message],
        () => 'You',
        (url) => url,
      ).map((i) => i.key),
    ).toEqual(['m:0', 'm:1']);
  });

  it('finds the tapped picture', () => {
    const images = galleryImages([photo('a', '2026-12-07T09:00:00.000Z')], () => '', resolve);
    expect(galleryIndexOf(images, 'https://api.test/v1/uploads/object/a.jpg')).toBe(0);
    expect(galleryIndexOf(images, 'missing')).toBe(0);
  });
});

describe('safeImageFileName', () => {
  it('keeps the extension and makes the name unique', () => {
    expect(safeImageFileName('Site photo.PNG', '/x', 5)).toBe('Site photo-5.png');
    expect(safeImageFileName('a/b:c', 'https://h/p/img.webp?x=1', 5)).toBe('a-b-c-5.webp');
    expect(safeImageFileName('', 'https://h/p/file', 5)).toBe('photo-5.jpg');
    expect(safeImageFileName('..', '/x.jpg', 5)).toBe('photo-5.jpg');
  });
});
