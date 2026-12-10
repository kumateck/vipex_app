import { useDeferredValue, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useListUserOptionsQuery } from '@/features/users/api/users.api';
import { useAuthStore } from '@/stores/auth-store';
import {
  useListCommunicationThreadsQuery,
  useListCommunicationUnreadCountsQuery,
} from '../../../api/communication.api';
import { lastMessageLine } from '../utils/last-message-line';
import { formatDirectoryTime } from '../utils/workplace-time';
import { WorkplaceConversationRow } from './workplace-conversation-row';
import { WorkplaceDirectorySearch } from './workplace-directory-search';

function groupInitials(title: string) {
  const parts = title.trim().split(/\s+/).filter(Boolean);
  return `${parts[0]?.[0] ?? 'G'}${parts.length > 1 ? (parts.at(-1)?.[0] ?? '') : ''}`.toUpperCase();
}

/** Group chats the user belongs to, newest activity first. */
export function CommunicationGroupList() {
  const [search, setSearch] = useState('');
  const term = useDeferredValue(search.trim().toLowerCase());
  const location = useLocation();
  const navigate = useNavigate();
  const query = useListCommunicationThreadsQuery({ threadType: 'group' });
  const unread = useListCommunicationUnreadCountsQuery();
  const unreadById = new Map(unread.data?.map((item) => [item.threadId, item]));
  const currentUserId = useAuthStore((state) => state.user?.id ?? null);
  const { data: people } = useListUserOptionsQuery();
  const nameById = new Map(people?.map((person) => [person.id, person.fullname]));
  const senderName = (userId: string) => nameById.get(userId);
  const groups = (query.data ?? [])
    .filter((row) => (row.title ?? 'Group').toLowerCase().includes(term))
    .toSorted((a, b) => (b.lastMessageAt ?? '').localeCompare(a.lastMessageAt ?? ''));

  return (
    <div className="flex h-full min-h-0 flex-col gap-2 p-2 px-1">
      <div className="flex items-center gap-2 px-1">
        <div className="min-w-0 flex-1">
          <WorkplaceDirectorySearch
            value={search}
            onChange={setSearch}
            placeholder="Search groups"
          />
        </div>
        <Button asChild variant="outline" size="icon">
          <Link
            to="/communication/chat/create?target=group"
            aria-label="New group"
            title="New group"
          >
            <Plus className="size-4" />
          </Link>
        </Button>
      </div>
      <ul className="min-h-0 flex-1 space-y-0.5 overflow-y-auto pr-1" aria-busy={query.isLoading}>
        {query.isLoading ? (
          <li className="p-2 text-sm" role="status">
            Loading groups…
          </li>
        ) : null}
        {query.isError ? (
          <li>
            <Button variant="ghost" onClick={() => void query.refetch()}>
              Could not load groups. Retry
            </Button>
          </li>
        ) : null}
        {query.isSuccess && !groups.length ? (
          <li className="text-muted-foreground p-2 text-sm">
            {term ? 'No matching groups' : 'You have no group chats yet.'}
          </li>
        ) : null}
        {groups.map((group) => {
          const to = `/communication/chat/${group.id}`;
          const counts = unreadById.get(group.id);
          const title = group.title || 'Group';
          return (
            <li key={group.id}>
              <WorkplaceConversationRow
                name={title}
                initials={groupInitials(title)}
                line={
                  lastMessageLine(group.lastMessage, { currentUserId, senderName }) ??
                  `${group.participantCount ?? 0} members`
                }
                time={formatDirectoryTime(group.lastMessageAt)}
                unreadCount={counts?.unreadCount ?? 0}
                mentionCount={counts?.mentionCount ?? 0}
                selected={location.pathname === to}
                onSelect={() => navigate(to)}
              />
            </li>
          );
        })}
      </ul>
    </div>
  );
}
