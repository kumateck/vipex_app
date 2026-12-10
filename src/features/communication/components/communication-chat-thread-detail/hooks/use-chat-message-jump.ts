import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

const HIGHLIGHT_MS = 3000;

/** Registers rendered rows so replies, pins and search can scroll to and highlight a message. */
export function useChatMessageJump() {
  const elementsRef = useRef<Map<string, HTMLElement>>(new Map());
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [highlightedMessageId, setHighlightedMessageId] = useState<string | null>(null);

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    [],
  );

  const registerMessageElement = useCallback((messageId: string, element: HTMLElement | null) => {
    if (element) elementsRef.current.set(messageId, element);
    else elementsRef.current.delete(messageId);
  }, []);

  const onJumpToMessage = useCallback((messageId: string) => {
    const target = elementsRef.current.get(messageId);
    if (!target) {
      toast.info('That message is older than the loaded conversation. Scroll up to load more.');
      return;
    }
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
    setHighlightedMessageId(messageId);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setHighlightedMessageId((current) => (current === messageId ? null : current));
      timerRef.current = null;
    }, HIGHLIGHT_MS);
  }, []);

  return { highlightedMessageId, registerMessageElement, onJumpToMessage };
}
