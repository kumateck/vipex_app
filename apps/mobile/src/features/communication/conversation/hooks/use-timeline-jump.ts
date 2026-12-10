import { useCallback, useEffect, useRef, useState } from 'react';
import type { ScrollView } from 'react-native';

const HIGHLIGHT_MS = 3000;

/** Remembers where each message is drawn so a reply quote or the pinned bar can jump to it. */
export function useTimelineJump() {
  const scrollRef = useRef<ScrollView | null>(null);
  const offsets = useRef(new Map<string, number>());
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const recordOffset = useCallback((messageId: string, y: number) => {
    offsets.current.set(messageId, y);
  }, []);

  const jumpTo = useCallback((messageId: string) => {
    const y = offsets.current.get(messageId);
    if (typeof y !== 'number' || !Number.isFinite(y)) return;
    scrollRef.current?.scrollTo({ y: Math.max(0, y - 32), animated: true });
    setHighlightedId(messageId);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setHighlightedId((current) => (current === messageId ? null : current));
      timer.current = null;
    }, HIGHLIGHT_MS);
  }, []);

  return { scrollRef, recordOffset, jumpTo, highlightedId };
}
