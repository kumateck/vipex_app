import { useCallback, useEffect, useState, type RefObject } from 'react';

/** Full screen for the viewer surface, with a plain message when the browser refuses. */
export function useImageFullscreen(surface: RefObject<HTMLDivElement | null>) {
  const [full, setFull] = useState(false);
  const [error, setError] = useState('');
  const toggleFull = useCallback(() => {
    setError('');
    const operation = document.fullscreenElement
      ? document.exitFullscreen()
      : surface.current?.requestFullscreen();
    void operation?.catch(() =>
      setError('Full screen is unavailable. You can still view and zoom this image.'),
    );
  }, [surface]);
  useEffect(() => {
    const node = surface.current;
    const update = () => setFull(Boolean(node) && document.fullscreenElement === node);
    document.addEventListener('fullscreenchange', update);
    return () => {
      document.removeEventListener('fullscreenchange', update);
      if (node && document.fullscreenElement === node)
        void document.exitFullscreen().catch(() => undefined);
    };
  }, [surface]);
  return { full, error, toggleFull };
}
