import { useCallback, useEffect, useMemo, useState } from 'react';
import { BackHandler } from 'react-native';
import type { ConversationMessage } from '../types/conversation.types';
import { isDeleted } from '../utils/message-state';

/** Select messages mode: tapping a message adds or removes it; deleted ones cannot be picked. */
export function useMessageSelection(messages: readonly ConversationMessage[]) {
  const [ids, setIds] = useState<ReadonlySet<string> | null>(null);

  const start = useCallback((message: ConversationMessage) => {
    setIds(new Set(isDeleted(message) ? [] : [message.id]));
  }, []);

  const toggle = useCallback((message: ConversationMessage) => {
    if (isDeleted(message) || message._optimistic) return;
    setIds((current) => {
      if (!current) return current;
      const next = new Set(current);
      if (next.has(message.id)) next.delete(message.id);
      else next.add(message.id);
      return next;
    });
  }, []);

  const cancel = useCallback(() => setIds(null), []);
  const active = ids !== null;

  // Android Back leaves selection instead of the conversation.
  useEffect(() => {
    if (!active) return undefined;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setIds(null);
      return true;
    });
    return () => sub.remove();
  }, [active]);

  const selected = useMemo(
    () => (ids ? messages.filter((message) => ids.has(message.id)) : []),
    [ids, messages],
  );

  return { active, ids, selected, start, toggle, cancel };
}

export type MessageSelection = ReturnType<typeof useMessageSelection>;
