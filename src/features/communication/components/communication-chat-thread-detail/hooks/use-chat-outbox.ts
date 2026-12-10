import { useCallback, useRef, useState } from 'react';
import { createId } from '@paralleldrive/cuid2';
import { useCreateCommunicationMessageMutation } from '../../../api/communication.api';

type SendRequest = Parameters<ReturnType<typeof useCreateCommunicationMessageMutation>[0]>[0];
export type OutboxEntry = {
  id: string;
  request: SendRequest;
  state: 'sending' | 'sent' | 'failed';
};

/**
 * Messages on their way to the server. Each carries an idempotent client message ID, and
 * deliveries run one after another per thread so text and attachments arrive in send order.
 */
export function useChatOutbox() {
  const [send] = useCreateCommunicationMessageMutation();
  const [entries, setEntries] = useState<OutboxEntry[]>([]);
  const chains = useRef(new Map<string, Promise<unknown>>());

  const setState = (id: string, state: OutboxEntry['state']) =>
    setEntries((current) => current.map((item) => (item.id === id ? { ...item, state } : item)));

  const deliver = useCallback(
    (entry: OutboxEntry) => {
      setState(entry.id, 'sending');
      const threadId = entry.request.threadId;
      const previous = chains.current.get(threadId) ?? Promise.resolve();
      const delivery = previous.then(async () => {
        try {
          await send(entry.request).unwrap();
          setState(entry.id, 'sent');
          return true;
        } catch {
          setState(entry.id, 'failed');
          return false;
        }
      });
      chains.current.set(threadId, delivery);
      return delivery;
    },
    [send],
  );

  const enqueue = useCallback(
    (request: SendRequest, clientMessageId?: string) => {
      const id = clientMessageId ?? createId();
      const entry: OutboxEntry = {
        id,
        request: { ...request, clientMessageId: id },
        state: 'sending',
      };
      setEntries((current) => [
        ...current.filter((item) => item.state !== 'sent' && item.id !== id),
        entry,
      ]);
      return deliver(entry);
    },
    [deliver],
  );

  const retry = useCallback((entry: OutboxEntry) => void deliver(entry), [deliver]);

  return { entries, enqueue, retry };
}
