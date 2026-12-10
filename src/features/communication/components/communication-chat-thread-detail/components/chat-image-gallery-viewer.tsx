import { lazy, Suspense } from 'react';
import type { UserOption } from '@/features/users/api/users.api';
import { formatDateTime } from '@/lib/dates';
import type { useChatImageGallery } from '../hooks/use-chat-image-gallery';

const ImageViewer = lazy(() =>
  import('@/components/image-viewer').then((module) => ({ default: module.ImageViewer })),
);

type Props = {
  gallery: ReturnType<typeof useChatImageGallery>;
  usersById: Map<string, UserOption>;
  currentUserId: string;
};

/** The conversation's image viewer: previous and next walk every loaded image. */
export function ChatImageGalleryViewer({ gallery, usersById, currentUserId }: Props) {
  const current = gallery.current;
  if (!current) return null;
  const image = gallery.index >= 0 ? gallery.images[gallery.index] : null;
  const sender = image?.senderUserId
    ? image.senderUserId === currentUserId
      ? 'You'
      : (usersById.get(image.senderUserId)?.fullname ?? 'Unknown user')
    : null;
  return (
    <Suspense fallback={null}>
      <ImageViewer
        open
        name={current.name}
        url={current.url}
        onClose={gallery.close}
        navigation={
          image
            ? {
                position: gallery.index + 1,
                total: gallery.images.length,
                previous: gallery.previous,
                next: gallery.next,
              }
            : undefined
        }
        details={
          image
            ? [
                ...(sender ? [{ label: 'Sent by', value: sender }] : []),
                ...(image.sentAt ? [{ label: 'Sent', value: formatDateTime(image.sentAt) }] : []),
              ]
            : undefined
        }
      />
    </Suspense>
  );
}
