import { useCallback, useState } from 'react';
import { listCommunicationThreads } from '@mobile/features/communication/services';
import { notifyError, notifySuccess } from '@mobile/lib/notify';
import type { MobileUserOption } from '@mobile/types/communication';
import { forwardMessage } from '../services/message-actions';
import type { ConversationMessage } from '../types/conversation.types';
import { forwardTargets, isForwardable, type ForwardTarget } from '../utils/forward';

type Params = {
  threadId: string;
  usersById: ReadonlyMap<string, MobileUserOption>;
  withAuth: <T>(run: (accessToken: string) => Promise<T>) => Promise<T>;
  /** Called after a successful forward (ends the selection). */
  onForwarded: () => void;
};

function errorText(error: unknown) {
  return error instanceof Error ? error.message : 'Try again.';
}

/** Forward one or several messages into conversations you already belong to. */
export function useForward({ threadId, usersById, withAuth, onForwarded }: Params) {
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [targets, setTargets] = useState<ForwardTarget[] | null>(null);
  const [sending, setSending] = useState(false);

  const open = useCallback(
    (candidates: ConversationMessage[]) => {
      const forwardable = candidates.filter(isForwardable);
      if (!forwardable.length) {
        notifyError('Can’t forward', 'Calls, meetings and deleted messages cannot be forwarded.');
        return;
      }
      setMessages(forwardable);
      setTargets(null);
      withAuth((token) => listCommunicationThreads(token))
        .then((threads) => setTargets(forwardTargets(threads, usersById, threadId)))
        .catch((error: unknown) => {
          setMessages([]);
          notifyError('Couldn’t load conversations', errorText(error));
        });
    },
    [threadId, usersById, withAuth],
  );

  const close = useCallback(() => {
    if (!sending) setMessages([]);
  }, [sending]);

  const submit = useCallback(
    async (threadIds: string[]) => {
      if (!threadIds.length || !messages.length) return;
      setSending(true);
      try {
        // One request per message, in conversation order, so copies arrive in order.
        for (const message of messages) {
          await withAuth((token) => forwardMessage(token, message.id, threadIds));
        }
        const where = threadIds.length === 1 ? 'conversation' : 'conversations';
        notifySuccess(`Sent to ${threadIds.length} ${where}.`, 'Forwarded');
        setMessages([]);
        onForwarded();
      } catch (error) {
        notifyError('Couldn’t forward', errorText(error));
      } finally {
        setSending(false);
      }
    },
    [messages, onForwarded, withAuth],
  );

  return { messages, targets, sending, open, close, submit };
}

export type ForwardControls = ReturnType<typeof useForward>;
