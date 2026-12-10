import { useMemo } from 'react';
import {
  useListCommunicationEngagementRequestsQuery,
  useListCommunicationThreadsQuery,
  useListCommunicationUnreadCountsQuery,
} from '../../../api/communication.api';

/** Unread totals for the Workplace title chips and audience segments. */
export function useWorkplaceDirectoryCounts() {
  const { data: threads = [] } = useListCommunicationThreadsQuery();
  const { data: unread = [] } = useListCommunicationUnreadCountsQuery();
  const { data: incoming = [] } = useListCommunicationEngagementRequestsQuery({
    view: 'incoming',
    status: 'pending',
  });

  return useMemo(() => {
    const typeById = new Map(threads.map((thread) => [thread.id, thread.threadType]));
    let chats = 0;
    let groups = 0;
    for (const row of unread) {
      if (!row.unreadCount) continue;
      const type = typeById.get(row.threadId);
      if (type === 'direct') chats += row.unreadCount;
      else if (type === 'group') groups += row.unreadCount;
    }
    return { chats, groups, requests: incoming.length };
  }, [incoming.length, threads, unread]);
}
