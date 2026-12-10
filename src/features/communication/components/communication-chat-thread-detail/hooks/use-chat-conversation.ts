import { useCallback, useMemo, useState } from 'react';
import { toast } from 'sonner';
import type { UserOption } from '@/features/users/api/users.api';
import type {
  CommunicationCallSession,
  CommunicationMessage,
} from '../../../api/communication.api';
import {
  ensureDisplayNameOnly,
  getDisplayNameForUser,
  hasUserFlag,
  isMessageFlagged,
} from '../utils/communication-chat-thread-detail-message';
import { copyTextOf, ownReactionOf } from '../utils/message-capabilities';
import { buildTranscriptRows } from '../utils/transcript-rows';
import type { ChatMessageContextValue } from './use-chat-message-context';
import { useChatFlaggedMessages } from './use-chat-flagged-messages';
import { useReportMessage } from '../../../moderation/hooks/use-report-message';
import { useJoinGroupCall } from './use-join-group-call';
import { useChatForward } from './use-chat-forward';
import { useChatImageGallery } from './use-chat-image-gallery';
import { useChatMessageJump } from './use-chat-message-jump';
import { useChatMessageSelection } from './use-chat-message-selection';
import { useChatReadReceipts } from './use-chat-read-receipts';

type Flag = 'pinnedByUserIds' | 'starredByUserIds';

type UseChatConversationParams = {
  threadId: string;
  currentUserId: string;
  isGroupLike: boolean;
  sharedPins: boolean;
  messages: CommunicationMessage[];
  usersById: Map<string, UserOption>;
  threadCalls: CommunicationCallSession[];
  nowTs: number;
  resolveMentionLabel: ChatMessageContextValue['resolveMentionLabel'];
  resolveReplySenderLabel: ChatMessageContextValue['resolveReplySenderLabel'];
  onReply: (message: CommunicationMessage) => void;
  onEdit: (message: CommunicationMessage) => void;
  onDelete: (message: CommunicationMessage) => void;
  onToggleFlag: (message: CommunicationMessage, flag: Flag, enabled: boolean) => Promise<void>;
  onReact: (message: CommunicationMessage, emoji: string, enabled: boolean) => Promise<void>;
  onOpenVideo: (url: string, label?: string) => void;
};

/** Transcript state and message actions for one conversation; the composer is wired apart. */
export function useChatConversation(params: UseChatConversationParams) {
  const { threadId, currentUserId, messages, usersById, threadCalls, onToggleFlag } = params;
  const [isSearching, setIsSearching] = useState(false);
  const [search, setSearch] = useState('');
  const jump = useChatMessageJump();
  const selection = useChatMessageSelection(messages);
  const { readReceipt } = useChatReadReceipts(threadId);
  const flagged = useChatFlaggedMessages(threadId);
  const forward = useChatForward(selection.cancel);
  const report = useReportMessage();
  const gallery = useChatImageGallery(messages);

  const term = search.trim().toLowerCase();
  const rows = useMemo(() => {
    const visible = term
      ? messages.filter((message) => message.body?.toLowerCase().includes(term))
      : messages;
    return buildTranscriptRows(visible, currentUserId);
  }, [currentUserId, messages, term]);

  const senderLabel = useCallback(
    (message: CommunicationMessage) => {
      if (!message.senderUserId) return 'System';
      if (message.senderUserId === currentUserId) return 'You';
      const fallback = ensureDisplayNameOnly(message.senderName, 'Unknown user');
      return getDisplayNameForUser(usersById, message.senderUserId, fallback);
    },
    [currentUserId, usersById],
  );

  const callStatusById = useMemo(
    () => new Map(threadCalls.map((call) => [call.id, call.status])),
    [threadCalls],
  );
  const liveCallStatus = useCallback(
    (message: CommunicationMessage) => {
      const metadata = message.metadataJson as Record<string, unknown> | null;
      const callId = metadata?.callId ?? metadata?.sessionId;
      return typeof callId === 'string' ? (callStatusById.get(callId) ?? null) : null;
    },
    [callStatusById],
  );

  const join = useJoinGroupCall({ enabled: params.sharedPins, threadCalls, nowTs: params.nowTs });

  const toggleFlag = useCallback(
    (message: CommunicationMessage, flag: Flag) =>
      void onToggleFlag(
        message,
        flag,
        !isMessageFlagged(message, currentUserId, flag, params.sharedPins),
      ),
    [currentUserId, onToggleFlag, params.sharedPins],
  );

  const copyText = useCallback(
    (selected: CommunicationMessage[]) => {
      const text = copyTextOf(selected, senderLabel);
      if (!text) return;
      void navigator.clipboard
        .writeText(text)
        .then(() => toast.success(selected.length > 1 ? 'Messages copied' : 'Text copied'))
        .catch(() => toast.error('Could not copy to the clipboard.'));
    },
    [senderLabel],
  );

  const starSelected = useCallback(async () => {
    const unstarred = selection.selectedMessages.filter(
      (message) => !hasUserFlag(message, currentUserId, 'starredByUserIds'),
    );
    for (const message of unstarred) await onToggleFlag(message, 'starredByUserIds', true);
    selection.cancel();
  }, [currentUserId, onToggleFlag, selection]);

  const { onReact, onReply, onEdit, onDelete, onOpenVideo } = params;
  const contextValue = useMemo<ChatMessageContextValue>(
    () => ({
      currentUserId,
      isGroupLike: params.isGroupLike,
      sharedPins: params.sharedPins,
      nowTs: params.nowTs,
      highlightedMessageId: jump.highlightedMessageId,
      selectionActive: selection.active,
      selectedIds: selection.selectedIds,
      senderLabel,
      readReceipt,
      liveCallStatus,
      joinableCallId: join.joinableCallId,
      onJoinCall: join.onJoinCall,
      resolveMentionLabel: params.resolveMentionLabel,
      resolveReplySenderLabel: params.resolveReplySenderLabel,
      registerMessageElement: jump.registerMessageElement,
      onJumpToMessage: jump.onJumpToMessage,
      onReply,
      onReact: (message, emoji) =>
        void onReact(message, emoji, ownReactionOf(message, currentUserId) !== emoji),
      onTogglePin: (message) => toggleFlag(message, 'pinnedByUserIds'),
      onToggleStar: (message) => toggleFlag(message, 'starredByUserIds'),
      onForward: forward.openForward,
      onReport: report.openReport,
      onCopyText: copyText,
      onStartSelection: selection.start,
      onToggleSelected: selection.toggle,
      onEdit,
      onDelete,
      onOpenVideo,
      onOpenImage: gallery.open,
    }),
    [
      copyText,
      currentUserId,
      forward.openForward,
      report.openReport,
      jump.highlightedMessageId,
      jump.onJumpToMessage,
      jump.registerMessageElement,
      liveCallStatus,
      join.joinableCallId,
      join.onJoinCall,
      onDelete,
      onEdit,
      onOpenVideo,
      gallery.open,
      onReact,
      onReply,
      params.isGroupLike,
      params.sharedPins,
      params.nowTs,
      params.resolveMentionLabel,
      params.resolveReplySenderLabel,
      readReceipt,
      selection.active,
      selection.selectedIds,
      selection.start,
      selection.toggle,
      senderLabel,
      toggleFlag,
    ],
  );

  return {
    rows,
    isFiltered: Boolean(term),
    search,
    setSearch,
    isSearching,
    toggleSearch: () => {
      setIsSearching((open) => !open);
      setSearch('');
    },
    contextValue,
    senderLabel,
    selection,
    starSelected,
    copyText,
    flagged,
    forward,
    report,
    gallery,
    toggleFlag,
  };
}
