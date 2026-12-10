import { useCallback, useMemo, useState } from 'react';
import type { CommunicationMessage } from '../../../api/communication.api';
import { galleryImages } from '../utils/gallery-images';

/** Which image the viewer shows, with previous and next across the loaded conversation. */
export function useChatImageGallery(messages: CommunicationMessage[]) {
  const images = useMemo(() => galleryImages(messages), [messages]);
  const [openUrl, setOpenUrl] = useState<{ messageId: string | null; url: string } | null>(null);
  const index = openUrl
    ? images.findIndex(
        (image) =>
          image.url === openUrl.url &&
          (!openUrl.messageId || image.messageId === openUrl.messageId),
      )
    : -1;

  const open = useCallback(
    (url: string, messageId: string | null = null) => setOpenUrl({ url, messageId }),
    [],
  );
  const close = useCallback(() => setOpenUrl(null), []);
  const move = (step: number) => {
    const next = images[index + step];
    if (next) setOpenUrl({ url: next.url, messageId: next.messageId });
  };

  return {
    images,
    index,
    /** A URL no longer in the transcript still opens on its own. */
    current: index >= 0 ? images[index] : openUrl ? { url: openUrl.url, name: 'Image' } : null,
    open,
    close,
    previous: index > 0 ? () => move(-1) : undefined,
    next: index >= 0 && index < images.length - 1 ? () => move(1) : undefined,
  };
}
