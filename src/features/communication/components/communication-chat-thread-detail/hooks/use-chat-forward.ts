import { useCallback, useState } from 'react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/TheAduseiErrorResponse';
import type { CommunicationMessage } from '../../../api/communication.api';
import { useForwardCommunicationMessageMutation } from '../../../api/communication-message-actions.api';
import { forwardableMessage } from '../utils/message-capabilities';

/** Forward one or several messages into conversations the user already belongs to. */
export function useChatForward(onForwarded?: () => void) {
  const [messages, setMessages] = useState<CommunicationMessage[]>([]);
  const [forwardMessage, { isLoading }] = useForwardCommunicationMessageMutation();

  const openForward = useCallback((candidates: CommunicationMessage[]) => {
    const forwardable = candidates.filter(forwardableMessage);
    if (!forwardable.length) {
      toast.error('Calls, meetings and deleted messages cannot be forwarded.');
      return;
    }
    setMessages(forwardable);
  }, []);

  const closeForward = useCallback(() => setMessages([]), []);

  const submitForward = useCallback(
    async (threadIds: string[]) => {
      if (!threadIds.length || !messages.length) return;
      try {
        for (const message of messages) {
          await forwardMessage({ id: message.id, threadIds }).unwrap();
        }
        const conversations = threadIds.length === 1 ? 'conversation' : 'conversations';
        toast.success(`Forwarded to ${threadIds.length} ${conversations}`);
        setMessages([]);
        onForwarded?.();
      } catch (error) {
        toast.error(getErrorMessage(error, '') || 'Could not forward the message.');
      }
    },
    [forwardMessage, messages, onForwarded],
  );

  return {
    forwardMessages: messages,
    isForwardOpen: messages.length > 0,
    isForwarding: isLoading,
    openForward,
    closeForward,
    submitForward,
  };
}
