import type { CommunicationThread } from '@mobile/types/communication';
import type { UserChatEntry } from '../../types/hub';
import type { DirectoryConversation } from '../types/directory';
import { directoryTime } from './directory-time';
import { messagePreview } from './message-preview';

type Input = {
  chatEntries: readonly UserChatEntry[];
  groupThreads: readonly CommunicationThread[];
  unreadById: Map<string, { unread: number; mentions: number }>;
  typingByThreadId: Record<string, boolean>;
  nameByUserId: Map<string, string>;
  currentUserId: string | null;
  now?: Date;
};

function timeOf(thread: CommunicationThread) {
  const value = thread.lastMessage?.createdAt ?? thread.lastMessageAt;
  const ms = value ? new Date(value).getTime() : 0;
  return { value: value ?? null, ms: Number.isNaN(ms) ? 0 : ms };
}

/** Direct and group conversations, newest first; archived threads are left out. */
export function directoryConversations(input: Input): DirectoryConversation[] {
  const rows: DirectoryConversation[] = [];
  const add = (
    thread: CommunicationThread,
    kind: 'direct' | 'group',
    title: string,
    subtitle: string | null,
  ) => {
    if (thread.isArchived) return;
    const time = timeOf(thread);
    const counts = input.unreadById.get(thread.id);
    const last = thread.lastMessage;
    const typing = Boolean(input.typingByThreadId[thread.id]);
    rows.push({
      key: thread.id,
      thread,
      kind,
      title,
      subtitle,
      preview: typing
        ? 'typing…'
        : messagePreview(last, {
            currentUserId: input.currentUserId,
            senderName: last?.senderUserId ? input.nameByUserId.get(last.senderUserId) : null,
            isGroup: kind === 'group',
          }) ||
          (thread.lastMessagePreview ?? ''),
      time: directoryTime(time.value, input.now),
      sortAt: time.ms,
      unread: counts?.unread ?? 0,
      mentions: counts?.mentions ?? 0,
      typing,
    });
  };
  for (const entry of input.chatEntries) {
    if (entry.thread) add(entry.thread, 'direct', entry.fullname, entry.roleName);
  }
  for (const thread of input.groupThreads)
    add(thread, 'group', thread.title?.trim() || 'Group', null);
  return rows.sort((a, b) => b.sortAt - a.sortAt);
}

/** Case-insensitive match on the title, role and preview. */
export function matchesSearch(row: DirectoryConversation, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return [row.title, row.subtitle, row.preview].some((value) => value?.toLowerCase().includes(q));
}
