import type { ConversationMessage } from '../types/conversation.types';

type UsersById = Map<string, { fullname?: string | null; email?: string | null }>;

/** The name to show for a message's sender: "You", the directory name, or what the message carries. */
export function senderLabel(
  message: Pick<ConversationMessage, 'senderUserId' | 'senderName'>,
  usersById: UsersById,
  currentUserId: string | null,
) {
  if (message.senderUserId && message.senderUserId === currentUserId) return 'You';
  const user = message.senderUserId ? usersById.get(message.senderUserId) : undefined;
  return (
    user?.fullname?.trim() || user?.email?.trim() || message.senderName?.trim() || 'Unknown user'
  );
}

export function typingText(names: string[]) {
  if (!names.length) return null;
  if (names.length === 1) return `${names[0]} is typing…`;
  if (names.length === 2) return `${names[0]} and ${names[1]} are typing…`;
  return `${names.length} people are typing…`;
}
