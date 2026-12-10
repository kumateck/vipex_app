import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import { sessionUserId } from '@mobile/lib/session-user';
import { useAuth } from '@mobile/providers/auth-provider';
import { useCommunicationHub } from '../../hooks';
import type { DirectorySegment } from '../types/directory';
import { directoryConversations, matchesSearch } from '../utils/directory-conversations';

/** Workplace directory state: segments, search and conversation rows over the hub data. */
export function useWorkplaceDirectory() {
  const hub = useCommunicationHub();
  const { session } = useAuth();
  const currentUserId = sessionUserId(session.user);
  const [segment, setSegment] = useState<DirectorySegment>('chats');
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);

  const nameByUserId = useMemo(
    () => new Map(hub.data.users.map((user) => [user.id, user.fullname])),
    [hub.data.users],
  );

  const conversations = useMemo(
    () =>
      directoryConversations({
        chatEntries: hub.chatEntries,
        groupThreads: hub.groupThreads,
        unreadById: hub.data.threadUnreadById,
        typingByThreadId: hub.typingByThreadId,
        nameByUserId,
        currentUserId,
      }),
    [
      currentUserId,
      hub.chatEntries,
      hub.data.threadUnreadById,
      hub.groupThreads,
      hub.typingByThreadId,
      nameByUserId,
    ],
  );

  const visible = useMemo(
    () =>
      conversations.filter(
        (row) =>
          (segment !== 'groups' || row.kind === 'group') && matchesSearch(row, deferredQuery),
      ),
    [conversations, deferredQuery, segment],
  );

  const counts = useMemo(() => {
    let chats = 0;
    let groups = 0;
    for (const row of conversations) {
      if (row.unread > 0) chats += 1;
      if (row.unread > 0 && row.kind === 'group') groups += 1;
    }
    return { chats, groups, requests: hub.data.incomingRequests.length };
  }, [conversations, hub.data.incomingRequests.length]);

  const selectForRequest = useCallback(
    (userId: string) => {
      hub.setSelectedRequestTargetId(userId);
      setSegment('requests');
    },
    [hub],
  );

  return { hub, segment, setSegment, query, setQuery, visible, counts, selectForRequest };
}
