import { getMobileErrorMessage } from '@mobile/lib/mobile-error-message';
import { sessionUserId } from '@mobile/lib/session-user';
import { mergeUpdatedMessage } from '../utils/message-merge';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocalSearchParams } from '@mobile/navigation/router-compat';
import { markCommunicationThreadRead } from '@mobile/features/communication/services';
import { notifyError } from '@mobile/lib/notify';
import { useAuth } from '@mobile/providers/auth-provider';
import type { CommunicationMessage, MobileUserOption } from '@mobile/types/communication';
import { useCommunicationSocket } from '@mobile/features/communication/use-communication-socket';
import { saveThreadMessageCache } from '@mobile/lib/communication-local';
import {
  buildMentionLookup,
  extractActiveMention,
  normalizeMentionHandle,
} from '@mobile/features/communication/utils/thread-mentions';
import {
  buildCurrentUserIdentitySet,
  normalizeIdentity,
} from '@mobile/features/communication/utils/thread-identity';
import { useThreadMessageSender } from '@mobile/features/communication/hooks/use-thread-message-sender';
import { getParticipantCount, resolveThreadTitle } from './use-communication-thread-helpers';
import { useThreadTyping } from './use-thread-typing';
import { flushThreadPendingQueue, loadThreadData } from './use-communication-thread-sync';
type ThreadMessage = CommunicationMessage & { _optimistic?: boolean; _failed?: boolean };
const noop = () => undefined;

export function useCommunicationThread() {
  const { withAuth, session } = useAuth();
  const params = useLocalSearchParams<{
    threadId?: string;
    title?: string;
    threadType?: string;
    peerUserId?: string;
  }>();
  const threadId = (params.threadId ?? '').trim();
  const routeTitle = typeof params.title === 'string' ? params.title : 'Chat';
  const threadType = typeof params.threadType === 'string' ? params.threadType.toLowerCase() : '';
  const peerUserId = typeof params.peerUserId === 'string' ? params.peerUserId.trim() : '';
  const showSenderNames =
    threadType === 'group' || threadType === 'channel' || routeTitle.startsWith('#');
  const currentUserId = sessionUserId(session.user);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [text, setText] = useState('');
  const [messages, setMessages] = useState<ThreadMessage[]>([]);
  const [replyToMessage, setReplyToMessage] = useState<ThreadMessage | null>(null);
  const [userOptions, setUserOptions] = useState<MobileUserOption[]>([]);
  const [selection, setSelection] = useState<{ start: number; end: number }>({ start: 0, end: 0 });
  const [_pendingQueueCount, setPendingQueueCount] = useState(0);
  const [showActions, setShowActions] = useState(false);
  const usersById = useMemo(
    () => new Map(userOptions.map((user) => [user.id, user])),
    [userOptions],
  );
  const currentUserIdentitySet = useMemo(
    () =>
      buildCurrentUserIdentitySet({
        currentUserSub: currentUserId ?? undefined,
        currentUserFullname: session.user?.fullname,
        currentUserEmail: session.user?.email,
        userOptions,
      }),
    [currentUserId, session.user?.email, session.user?.fullname, userOptions],
  );
  const typing = useThreadTyping({ threadId, currentUserIdentitySet, usersById });
  const mentionLookup = useMemo(() => buildMentionLookup(userOptions), [userOptions]);
  const activeMention = useMemo(
    () => extractActiveMention(text, selection.start),
    [selection.start, text],
  );
  // Direct chats have no mentions; only group-style threads show the @ list.
  const mentionsEnabled = threadType !== 'direct';
  const mentionSuggestions = useMemo(() => {
    if (!activeMention || !mentionsEnabled) return [];
    const query = normalizeMentionHandle(activeMention.query);
    const filtered = userOptions.filter((user) => {
      if (!query) return true;
      const full = normalizeMentionHandle(user.fullname);
      const first = normalizeMentionHandle(user.fullname.split(/\s+/)[0] ?? '');
      const emailPrefix = normalizeMentionHandle(user.email.split('@')[0] ?? '');
      return full.includes(query) || first.includes(query) || emailPrefix.includes(query);
    });
    return filtered.slice(0, 6);
  }, [activeMention, mentionsEnabled, userOptions]);
  const dedupeMessages = useCallback((entries: ThreadMessage[]) => {
    const seen = new Set<string>();
    const deduped: ThreadMessage[] = [];
    for (const entry of entries) {
      if (!entry?.id) continue;
      if (seen.has(entry.id)) continue;
      seen.add(entry.id);
      deduped.push(entry);
    }
    return deduped;
  }, []);
  const loadMessages = useCallback(async () => {
    try {
      await loadThreadData({
        threadId,
        withAuth,
        dedupeMessages,
        setMessages,
        setUserOptions,
        setPendingQueueCount,
        setLoading,
      });
    } catch (error) {
      notifyError(
        'Chat load failed',
        getMobileErrorMessage(error, '') || 'Unable to load thread messages',
      );
    } finally {
      setLoading(false);
    }
  }, [dedupeMessages, threadId, withAuth]);
  useEffect(() => {
    void loadMessages();
  }, [loadMessages]);
  const { isConnected, setTyping } = useCommunicationSocket(session.accessToken, {
    onMessageCreated: (payload) => {
      if (payload.threadId !== threadId) return;
      setMessages((prev) =>
        prev.some((item) => item.id === payload.id) ? prev : dedupeMessages([...prev, payload]),
      );
      void loadMessages();
      if (payload.senderUserId && payload.senderUserId !== currentUserId) {
        // Read sync is best effort; a failure must not surface as an error.
        void withAuth((token) => markCommunicationThreadRead(token, { threadId })).catch(noop);
      }
    },
    onMessageUpdated: (payload) => {
      if (payload.threadId !== threadId) return;
      setMessages((prev) => mergeUpdatedMessage(prev, payload));
    },
    onTypingUpdated: typing.onTypingUpdated,
  });
  const flushPendingQueue = useCallback(async () => {
    await flushThreadPendingQueue({ threadId, withAuth, dedupeMessages, setMessages });
  }, [dedupeMessages, threadId, withAuth]);
  useEffect(() => {
    if (!isConnected) return;
    void flushPendingQueue();
  }, [flushPendingQueue, isConnected]);
  useEffect(() => {
    if (!threadId) return;
    const typing = text.trim().length > 0;
    setTyping(threadId, typing);
    return () => setTyping(threadId, false);
  }, [setTyping, text, threadId]);
  useEffect(() => {
    if (!threadId) return;
    const compact = messages.map((message) => ({
      id: message.id,
      threadId: message.threadId,
      senderUserId: message.senderUserId,
      messageType: message.messageType,
      body: message.body,
      metadataJson: message.metadataJson,
      createdAt: message.createdAt,
      editedAt: message.editedAt ?? null,
      deletedAt: message.deletedAt ?? null,
    }));
    void saveThreadMessageCache(threadId, compact);
  }, [messages, threadId]);
  const onSend = useThreadMessageSender({
    currentUserId,
    dedupeMessages,
    loadMessages,
    mentionLookup,
    mentionsEnabled,
    replyToMessage,
    text,
    threadId,
    usersById,
    withAuth,
    setSending,
    setText,
    setReplyToMessage,
    setMessages,
    setPendingQueueCount,
    setShowActions,
  });
  const insertMention = useCallback(
    (user: MobileUserOption | 'everyone') => {
      const active = extractActiveMention(text, selection.start);
      if (!active) return;
      const handle =
        user === 'everyone'
          ? 'everyone'
          : normalizeMentionHandle(
              user.email.split('@')[0] ?? user.fullname.split(/\s+/)[0] ?? 'user',
            );
      const next = text.slice(0, active.startIndex) + handle + ' ' + text.slice(active.endIndex);
      setText(next);
      const caret = active.startIndex + handle.length + 1;
      setSelection({ start: caret, end: caret });
    },
    [selection.start, text],
  );
  const isMyMessage = useCallback(
    (message: ThreadMessage) => {
      if (message._optimistic) return true;
      const sender = normalizeIdentity(message.senderUserId);
      if (!sender) return false;
      return currentUserIdentitySet.has(sender);
    },
    [currentUserIdentitySet],
  );
  const participantCount = useMemo(
    () => getParticipantCount(messages, currentUserId),
    [currentUserId, messages],
  );
  const title = useMemo(
    () =>
      resolveThreadTitle({
        threadType,
        routeTitle,
        messages,
        usersById,
        peerUserId,
        currentUserIdentitySet,
        currentUserSub: currentUserId ?? undefined,
        currentUserFullname: session.user?.fullname,
        currentUserEmail: session.user?.email,
      }),
    [
      messages,
      peerUserId,
      routeTitle,
      currentUserIdentitySet,
      session.user?.email,
      session.user?.fullname,
      currentUserId,
      threadType,
      usersById,
    ],
  );
  return {
    threadId,
    title,
    isDirectThread: threadType === 'direct',
    loading,
    sending,
    text,
    setText,
    replyToMessage,
    setReplyToMessage,
    messages,
    userOptions,
    usersById,
    selection,
    setSelection,
    showActions,
    setShowActions,
    activeMention,
    mentionSuggestions,
    isSocketConnected: isConnected,
    loadMessages,
    withAuth,
    onSend,
    insertMention,
    currentUserId,
    isMyMessage,
    showSenderNames,
    participantCount,
    typingUsers: typing.typingUsers,
  };
}
