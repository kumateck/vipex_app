import { createContext, useContext } from 'react';

export type ImageViewerApi = { open: (url: string) => void };

export const ImageViewerContext = createContext<ImageViewerApi | null>(null);

/** Opens a chat picture full screen; null outside a conversation (pictures open in another app). */
export function useImageViewer() {
  return useContext(ImageViewerContext);
}
