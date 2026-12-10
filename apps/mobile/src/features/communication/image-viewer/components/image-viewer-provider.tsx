import { useMemo, useState, type PropsWithChildren } from 'react';
import { ImageViewerContext, type ImageViewerApi } from '../hooks/use-image-viewer';
import type { GalleryImage } from '../types/image-viewer.types';
import { galleryIndexOf } from '../utils/gallery';
import { ImageViewer } from './image-viewer';

/** Lets pictures in a conversation open full screen with the conversation's other pictures. */
export function ImageViewerProvider({
  images,
  children,
}: PropsWithChildren<{ images: readonly GalleryImage[] }>) {
  const [startIndex, setStartIndex] = useState<number | null>(null);
  const api = useMemo<ImageViewerApi>(
    () => ({ open: (url) => setStartIndex(galleryIndexOf(images, url)) }),
    [images],
  );
  return (
    <ImageViewerContext.Provider value={api}>
      {children}
      {startIndex !== null && images.length ? (
        <ImageViewer images={images} startIndex={startIndex} onClose={() => setStartIndex(null)} />
      ) : null}
    </ImageViewerContext.Provider>
  );
}
