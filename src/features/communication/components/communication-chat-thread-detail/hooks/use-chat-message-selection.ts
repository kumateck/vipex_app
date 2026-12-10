import { useCallback, useMemo, useState } from 'react';
import type { CommunicationMessage } from '../../../api/communication.api';

/** "Select messages" mode: a set of chosen message ids shown with a selection bar. */
export function useChatMessageSelection(messages: CommunicationMessage[]) {
  const [active, setActive] = useState(false);
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(() => new Set());

  const start = useCallback((message?: CommunicationMessage) => {
    setActive(true);
    setSelectedIds(message && !message.deletedAt ? new Set([message.id]) : new Set());
  }, []);

  const cancel = useCallback(() => {
    setActive(false);
    setSelectedIds(new Set());
  }, []);

  const toggle = useCallback((message: CommunicationMessage) => {
    if (message.deletedAt) return;
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(message.id)) next.delete(message.id);
      else next.add(message.id);
      return next;
    });
  }, []);

  const selectedMessages = useMemo(
    () => messages.filter((message) => selectedIds.has(message.id)),
    [messages, selectedIds],
  );

  return { active, selectedIds, selectedMessages, start, cancel, toggle };
}
