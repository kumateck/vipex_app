import type { CommunicationMessage } from '../../../api/communication.api';
import { resolveComposerKey } from '../../../composer/utils/composer-keys';
import {
  getDisplayNameForUser,
  looksLikeInternalId,
} from '../utils/communication-chat-thread-detail-message';
import { normalizeMentionHandle } from '../utils/communication-chat-thread-detail-mentions';

type UsersById = Map<string, { fullname?: string | null; email?: string | null }>;

export function resolveMentionLabel(
  handle: string,
  userIdByMentionHandle: Map<string, string>,
  usersById: UsersById,
) {
  const normalized = normalizeMentionHandle(handle);
  if (!normalized) return 'unknown';
  if (normalized === 'everyone') return 'everyone';
  const userId = userIdByMentionHandle.get(normalized);
  if (userId) return getDisplayNameForUser(usersById, userId, 'unknown');
  if (looksLikeInternalId(normalized)) return 'unknown';
  return normalized;
}

export function resolveReplySenderLabel(input: {
  sender?: string;
  senderUserId?: string | null;
  currentUserId: string;
  usersById: UsersById;
}) {
  if (input.senderUserId && input.senderUserId === input.currentUserId) return 'You';
  if (input.senderUserId) {
    return getDisplayNameForUser(
      input.usersById,
      input.senderUserId,
      input.sender?.trim() || 'Original message',
    );
  }
  return input.sender?.trim() || 'Original message';
}

/** Reply fields the transcript reads from a message's metadata (kept as before v2). */
export function buildReplyMetadata(
  replyTo: CommunicationMessage,
  currentUserId: string,
  usersById: UsersById,
) {
  const sender =
    currentUserId && replyTo.senderUserId === currentUserId
      ? 'You'
      : replyTo.senderUserId
        ? getDisplayNameForUser(
            usersById,
            replyTo.senderUserId,
            replyTo.senderName?.trim() || 'Unknown user',
          )
        : replyTo.senderName?.trim() || 'Unknown user';
  return {
    replyTo: {
      id: replyTo.id,
      body: replyTo.body ?? '',
      sender,
      senderName: sender,
      senderUserId: replyTo.senderUserId ?? null,
    },
    replyToBody: replyTo.body ?? '',
    replyToSender: sender,
    replyToSenderName: sender,
    replyToSenderUserId: replyTo.senderUserId ?? null,
  };
}

type MentionKeys = {
  count: number;
  move: (step: 1 | -1) => void;
  pick: () => void;
  dismiss: () => void;
};

/** Applies one key press: mention navigation first, then Escape (cancel) and Enter (send). */
export function handleComposerKeyDown(input: {
  event: React.KeyboardEvent<HTMLTextAreaElement>;
  mentions: MentionKeys;
  hasContext: boolean;
  onCancelContext: () => void;
  onSendMessage: () => Promise<void>;
}) {
  const { event, mentions } = input;
  const action = resolveComposerKey({
    key: event.key,
    shiftKey: event.shiftKey,
    isComposing: event.nativeEvent.isComposing,
    keyCode: event.keyCode,
    mentionOptionCount: mentions.count,
    hasContext: input.hasContext,
  });
  if (action === 'none') return;
  event.preventDefault();
  if (action === 'mention-next') mentions.move(1);
  else if (action === 'mention-previous') mentions.move(-1);
  else if (action === 'mention-pick') mentions.pick();
  else if (action === 'mention-dismiss') mentions.dismiss();
  else if (action === 'cancel-context') input.onCancelContext();
  else void input.onSendMessage();
}
