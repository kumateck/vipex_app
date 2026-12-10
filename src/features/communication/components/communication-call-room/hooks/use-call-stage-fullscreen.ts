import { useEffect, useRef, useState } from 'react';

export function useCallStageFullscreen() {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [isStageFullscreen, setIsStageFullscreen] = useState(false);
  const [isPseudoFullscreen, setIsPseudoFullscreen] = useState(false);

  useEffect(() => {
    const onFullscreenChange = () => {
      const webkitDoc = document as Document & { webkitFullscreenElement?: Element | null };
      setIsStageFullscreen(
        Boolean(document.fullscreenElement || webkitDoc.webkitFullscreenElement),
      );
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    document.addEventListener('webkitfullscreenchange', onFullscreenChange as EventListener);
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', onFullscreenChange as EventListener);
    };
  }, []);

  useEffect(() => {
    if (!isPseudoFullscreen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsPseudoFullscreen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isPseudoFullscreen]);

  const onToggleStageFullscreen = async () => {
    if (!stageRef.current) return;
    try {
      const doc = document as Document & { webkitExitFullscreen?: () => Promise<void> | void };
      const node = stageRef.current as HTMLElement & {
        webkitRequestFullscreen?: () => Promise<void> | void;
      };
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (
        doc.webkitExitFullscreen &&
        (document as Document & { webkitFullscreenElement?: Element }).webkitFullscreenElement
      ) {
        await doc.webkitExitFullscreen();
      } else if (node.requestFullscreen) {
        await node.requestFullscreen();
      } else if (node.webkitRequestFullscreen) {
        await node.webkitRequestFullscreen();
      } else {
        setIsPseudoFullscreen((prev) => !prev);
      }
    } catch {
      setIsPseudoFullscreen((prev) => !prev);
    }
  };

  return { stageRef, isStageFullscreen, isPseudoFullscreen, onToggleStageFullscreen };
}
