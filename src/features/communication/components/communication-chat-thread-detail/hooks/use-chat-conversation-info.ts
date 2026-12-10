import { useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import type { UserOption } from '@/features/users/api/users.api';
import { useAuthStore } from '@/stores/auth-store';
import {
  type CommunicationMessage,
  type CommunicationThread,
  useListCommunicationPresenceQuery,
} from '../../../api/communication.api';
import type { ConversationHeaderInfo } from '../components/chat-conversation-header';
import { prettyValue } from '../utils/communication-chat-thread-detail-message';

const PRESENCE = new Set(['online', 'away', 'busy', 'offline']);

function initialsOf(title: string) {
  const parts = title.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? '?';
  const last = parts.length > 1 ? (parts.at(-1)?.[0] ?? '') : '';
  return `${first}${last}`.toUpperCase();
}

/** Name of the last peer who wrote, for direct threads opened before the user list loads. */
function peerNameFromMessages(
  messages: CommunicationMessage[],
  currentUserId: string,
  users: Map<string, UserOption>,
) {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const message = messages[index];
    if (!message?.senderUserId || message.senderUserId === currentUserId) continue;
    const name = users.get(message.senderUserId)?.fullname?.trim() || message.senderName?.trim();
    if (name) return name;
  }
  return '';
}

/** Header identity: title, initials, "role · availability" or "Group · N members", presence. */
export function useChatConversationInfo(params: {
  thread: CommunicationThread | null;
  messages: CommunicationMessage[];
  usersById: Map<string, UserOption>;
  currentUserId: string;
}): ConversationHeaderInfo {
  const { thread, messages, usersById, currentUserId } = params;
  const location = useLocation();
  const self = useAuthStore((state) => state.user);
  const { data: presenceRows = [] } = useListCommunicationPresenceQuery();
  const optimisticTitle =
    (location.state as { optimisticThreadTitle?: string } | null)?.optimisticThreadTitle?.trim() ??
    '';

  return useMemo(() => {
    const selfNames = new Set(
      [currentUserId, self?.fullname ?? '', self?.email ?? '']
        .map((value) => value.trim().toLowerCase())
        .filter(Boolean),
    );
    const storedTitle = thread?.title?.trim() ?? '';
    const safeTitle = storedTitle && !selfNames.has(storedTitle.toLowerCase()) ? storedTitle : '';
    const isDirect = thread?.threadType === 'direct';
    const peer =
      isDirect && thread?.directPeerUserId ? usersById.get(thread.directPeerUserId) : undefined;
    const title =
      (isDirect
        ? peer?.fullname || peerNameFromMessages(messages, currentUserId, usersById) || safeTitle
        : safeTitle) ||
      optimisticTitle ||
      'Conversation';
    const status = peer
      ? (presenceRows.find((row) => row.userId === peer.id)?.status ?? 'offline')
      : null;
    const presence =
      status && PRESENCE.has(status) ? (status as ConversationHeaderInfo['presence']) : null;
    const subtitle = isDirect
      ? [
          peer?.roleName || 'Colleague',
          presence === 'online' ? 'available' : (presence ?? 'offline'),
        ].join(' · ')
      : thread
        ? `${prettyValue(thread.threadType)}${thread.participantCount ? ` · ${thread.participantCount} members` : ''}`
        : 'Conversation';
    return { title, initials: initialsOf(title), subtitle, isGroupLike: !isDirect, presence };
  }, [
    currentUserId,
    messages,
    optimisticTitle,
    presenceRows,
    self?.email,
    self?.fullname,
    thread,
    usersById,
  ]);
}
