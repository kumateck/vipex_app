import { useDeferredValue, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import type { ChatContact } from '../types/communication-sidebar.types';
import { formatDirectoryTime } from '../utils/workplace-time';
import { WorkplaceConversationRow } from './workplace-conversation-row';
import { WorkplaceDirectorySearch } from './workplace-directory-search';

type CommunicationContactListPanelProps = {
  mode: 'chats' | 'colleagues';
  contacts: ChatContact[];
  isLoadingUsers: boolean;
  startingUserId: string | null;
  onContactSelect: (contact: ChatContact) => Promise<void>;
  onOpenRequestDialog: (targetUserId?: string) => void;
};

function ContactRowSkeleton() {
  return (
    <div className="flex items-center gap-3 px-2.5 py-2" aria-hidden="true">
      <Skeleton className="size-10 rounded-full" />
      <div className="flex flex-1 flex-col gap-1.5">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-3 w-36" />
      </div>
    </div>
  );
}

function activityOf(contact: ChatContact, isChats: boolean) {
  if (contact.draftMessage)
    return { line: `Draft: ${contact.draftMessage}`, tone: 'draft' as const };
  if (contact.isTyping) return { line: 'Typing…', tone: 'typing' as const };
  if (isChats && contact.lastMessageLine)
    return { line: contact.lastMessageLine, tone: 'muted' as const };
  const profile = [contact.roleName, contact.locationName ?? contact.branchName]
    .filter(Boolean)
    .join(' · ');
  if (profile) return { line: profile, tone: 'muted' as const };
  return { line: isChats ? 'Colleague' : 'Start a conversation', tone: 'muted' as const };
}

/** Chats (existing direct threads) or Colleagues (people to start or request a chat with). */
export function CommunicationContactListPanel({
  mode,
  contacts,
  isLoadingUsers,
  startingUserId,
  onContactSelect,
  onOpenRequestDialog,
}: CommunicationContactListPanelProps) {
  const location = useLocation();
  const isChats = mode === 'chats';
  const [search, setSearch] = useState('');
  const term = useDeferredValue(search.trim().toLowerCase());
  const visible = useMemo(
    () =>
      term
        ? contacts.filter((contact) =>
            [contact.fullname, contact.roleName, contact.branchName, contact.locationName]
              .filter(Boolean)
              .some((value) => value!.toLowerCase().includes(term)),
          )
        : contacts,
    [contacts, term],
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      <div className="flex items-center gap-2 px-1">
        <div className="min-w-0 flex-1">
          <WorkplaceDirectorySearch
            value={search}
            onChange={setSearch}
            placeholder={isChats ? 'Search chats' : 'Search colleagues'}
          />
        </div>
        {!isChats ? (
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => onOpenRequestDialog()}
            aria-label="Request to chat"
            title="Request to chat"
          >
            <UserPlus className="size-4" />
          </Button>
        ) : null}
      </div>
      <div className="flex items-center justify-between px-2 text-xs">
        <span className="font-medium">{isChats ? 'Chats' : 'Colleagues'}</span>
        <span className="text-muted-foreground">
          {isChats ? 'All conversations' : 'Your scope first'}
        </span>
      </div>
      <ul className="min-h-0 flex-1 space-y-0.5 overflow-y-auto pr-1" aria-busy={isLoadingUsers}>
        {isLoadingUsers ? (
          <>
            <ContactRowSkeleton />
            <ContactRowSkeleton />
            <ContactRowSkeleton />
          </>
        ) : null}
        {!isLoadingUsers && !visible.length ? (
          <li className="text-muted-foreground px-2 py-1 text-xs">
            {term ? 'No matches.' : isChats ? 'No chats yet.' : 'No colleagues found.'}
          </li>
        ) : null}
        {visible.map((contact) => {
          const activity = activityOf(contact, isChats);
          return (
            <li key={contact.id}>
              <WorkplaceConversationRow
                name={contact.fullname}
                initials={contact.initials}
                line={activity.line}
                lineTone={activity.tone}
                time={isChats ? formatDirectoryTime(contact.lastMessageAt) : null}
                unreadCount={isChats ? contact.unreadCount : 0}
                mentionCount={isChats ? contact.mentionCount : 0}
                isOnline={contact.isOnline}
                selected={
                  !!contact.threadId &&
                  location.pathname === `/communication/chat/${contact.threadId}`
                }
                disabled={startingUserId === contact.id}
                trailing={
                  !isChats && contact.requiresRequest ? (
                    <span className="border-status-warning/40 bg-status-warning-surface text-status-warning rounded border px-1.5 py-0.5 text-[10px]">
                      Request
                    </span>
                  ) : null
                }
                onSelect={() => void onContactSelect(contact)}
              />
            </li>
          );
        })}
      </ul>
    </div>
  );
}
