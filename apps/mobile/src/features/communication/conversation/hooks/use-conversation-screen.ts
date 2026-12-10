import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAttachmentSender } from '@mobile/features/communication/attachments';
import { useCommunicationThread } from '@mobile/features/communication/hooks/use-communication-thread';
import { markConversationOpen } from '@mobile/features/push';
import { voicePlayer } from '@mobile/features/communication/voice-notes';
import type { SheetAction } from '../components/message-actions-sheet';
import type { ConversationMessage } from '../types/conversation.types';
import { copyTextOf } from '../utils/forward';
import { latestPinned } from '../utils/message-state';
import { senderLabel, typingText } from '../utils/sender-label';
import { buildTimeline } from '../utils/timeline';
import { useForward } from './use-forward';
import { useMessageActions } from './use-message-actions';
import { useMessageSelection } from './use-message-selection';
import { useReadState } from './use-read-state';
import { useTimelineJump } from './use-timeline-jump';

/** Everything the conversation screen shows and does, apart from drawing it. */
export function useConversationScreen() {
  const thread = useCommunicationThread();
  const { threadId, withAuth, loadMessages, currentUserId, usersById } = thread;
  useEffect(() => (threadId ? markConversationOpen(threadId) : undefined), [threadId]);
  useEffect(() => () => void voicePlayer.stop(), [threadId]);

  const messages = thread.messages as ConversationMessage[];
  const attachments = useAttachmentSender({ threadId, withAuth, onSent: loadMessages });
  const jump = useTimelineJump();
  const actions = useMessageActions({ currentUserId, withAuth, refresh: loadMessages });
  const rows = useMemo(() => buildTimeline(messages), [messages]);
  const pinned = useMemo(() => latestPinned(messages), [messages]);
  const latestId = messages.length ? messages[messages.length - 1]!.id : null;
  const readStates = useReadState(threadId, latestId, withAuth);
  const selection = useMessageSelection(messages);
  const forward = useForward({
    threadId,
    usersById,
    withAuth,
    onForwarded: selection.cancel,
  });

  const [menuFor, setMenuFor] = useState<ConversationMessage | null>(null);
  const [editing, setEditing] = useState<ConversationMessage | null>(null);
  const [reporting, setReporting] = useState<ConversationMessage | null>(null);

  const nameOf = useCallback(
    (message: Pick<ConversationMessage, 'senderUserId' | 'senderName'>) =>
      senderLabel(message, usersById, currentUserId),
    [currentUserId, usersById],
  );

  const onMenuAction = useCallback(
    (action: SheetAction) => {
      const message = menuFor;
      setMenuFor(null);
      if (!message) return;
      if (action === 'reply') thread.setReplyToMessage(message);
      if (action === 'forward') forward.open([message]);
      if (action === 'select') selection.start(message);
      if (action === 'copy') actions.copy(message);
      if (action === 'pin') void actions.togglePin(message);
      if (action === 'star') void actions.toggleStar(message);
      if (action === 'edit') setEditing(message);
      if (action === 'delete') void actions.remove(message);
      if (action === 'report') setReporting(message);
    },
    [actions, forward, menuFor, selection, thread],
  );

  const onMenuReact = useCallback(
    (emoji: string) => {
      const message = menuFor;
      setMenuFor(null);
      if (message) void actions.react(message, emoji);
    },
    [actions, menuFor],
  );

  const selectionActions = useMemo(
    () => ({
      star: () => void actions.starAll(selection.selected).then((ok) => ok && selection.cancel()),
      copy: () => {
        actions.copyText(copyTextOf(selection.selected, nameOf));
        selection.cancel();
      },
      forward: () => forward.open(selection.selected),
    }),
    [actions, forward, nameOf, selection],
  );

  return {
    thread,
    selection,
    selectionActions,
    forward,
    attachments,
    jump,
    actions,
    rows,
    pinned,
    readStates,
    nameOf,
    typingLabel: typingText(thread.typingUsers),
    replySenderLabel: thread.replyToMessage ? nameOf(thread.replyToMessage) : '',
    menu: { message: menuFor, open: setMenuFor, close: () => setMenuFor(null) },
    onMenuAction,
    onMenuReact,
    editing: { message: editing, close: () => setEditing(null) },
    reporting: { message: reporting, close: () => setReporting(null) },
  };
}

export type ConversationScreenState = ReturnType<typeof useConversationScreen>;
