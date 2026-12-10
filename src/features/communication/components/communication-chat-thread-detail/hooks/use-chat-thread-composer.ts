import { getErrorMessage as getApplicationErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import type { UserOption } from '@/features/users/api/users.api';
import {
  useUpdateCommunicationMessageMutation,
  type CommunicationMessage,
} from '../../../api/communication.api';
import { useAttachmentUploader } from '../../../composer/hooks/use-attachment-uploader';
import { useComposerAttachments } from '../../../composer/hooks/use-composer-attachments';
import { useComposerDraft } from '../../../composer/hooks/use-composer-draft';
import { useComposerMentions } from '../../../composer/hooks/use-composer-mentions';
import { attachmentStore } from '../../../composer/services/attachment-store';
import { confirmMentionNotifications } from '../../../composer/utils/confirm-mentions';
import type { ComposerMessageKind } from '../types/communication-chat-thread-detail.types';
import {
  buildMentionLookup,
  extractMentionsFromText,
} from '../utils/communication-chat-thread-detail-mentions';
import { asRecord } from '../utils/communication-chat-thread-detail-media';
import { getDisplayNameForUser } from '../utils/communication-chat-thread-detail-message';
import { useChatOutbox } from './use-chat-outbox';
import {
  buildReplyMetadata,
  handleComposerKeyDown,
  resolveMentionLabel,
  resolveReplySenderLabel,
} from './use-chat-thread-composer-helpers';

const NO_MENTIONS = { mentionAll: false, mentionedUserIds: [] as string[] };

type UseChatThreadComposerParams = {
  normalizedThreadId: string;
  currentUserId: string;
  userOptions: UserOption[];
  /** False in direct chats: no @ list and no mention notifications. */
  mentionsEnabled: boolean;
  usersById: Map<string, { fullname?: string | null; email?: string | null }>;
  setTyping: (threadId: string, isTyping: boolean) => void;
  refetchMessages: () => void;
};

export function useChatThreadComposer({
  normalizedThreadId,
  currentUserId,
  userOptions,
  mentionsEnabled,
  usersById,
  setTyping,
  refetchMessages,
}: UseChatThreadComposerParams) {
  const [editingMessage, setEditingMessage] = useState<CommunicationMessage | null>(null);
  const [newMessage, setNewMessage] = useComposerDraft({
    userId: currentUserId,
    threadId: normalizedThreadId,
    paused: Boolean(editingMessage),
  });
  const [messageKind, setMessageKind] = useState<ComposerMessageKind>('text');
  const [mediaUrl, setMediaUrl] = useState('');
  const [mediaLabel, setMediaLabel] = useState('');
  const [showMediaComposer, setShowMediaComposer] = useState(false);
  const [replyToMessage, setReplyToMessage] = useState<CommunicationMessage | null>(null);

  const composerInputRef = useRef<HTMLTextAreaElement | null>(null);
  const typingStopTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const outbox = useChatOutbox();
  const attachments = useComposerAttachments(normalizedThreadId);
  useAttachmentUploader({ sendMessage: outbox.enqueue, onSent: refetchMessages });
  const [updateMessage, { isLoading: isSendingMessage }] = useUpdateCommunicationMessageMutation();
  const mentions = useComposerMentions({
    value: newMessage,
    setValue: setNewMessage,
    userOptions,
    inputRef: composerInputRef,
    enabled: mentionsEnabled,
  });

  const mentionLookup = useMemo(() => buildMentionLookup(userOptions), [userOptions]);
  const isMediaMode = messageKind !== 'text';
  const hasText = isMediaMode ? Boolean(mediaUrl.trim()) : Boolean(newMessage.trim());
  const canSendMessage = hasText || (!editingMessage && !isMediaMode && attachments.hasSendable);

  useEffect(
    () => () => {
      if (typingStopTimer.current) clearTimeout(typingStopTimer.current);
    },
    [],
  );

  const onMessageInputChange = (value: string) => {
    setNewMessage(value);
    if (!normalizedThreadId) return;
    setTyping(normalizedThreadId, value.trim().length > 0);
    if (typingStopTimer.current) clearTimeout(typingStopTimer.current);
    typingStopTimer.current = setTimeout(() => setTyping(normalizedThreadId, false), 1800);
  };

  const cancelContext = useCallback(() => {
    if (editingMessage) {
      setEditingMessage(null);
      setNewMessage('');
      return;
    }
    setReplyToMessage(null);
  }, [editingMessage, setNewMessage]);

  const onSendMessage = async () => {
    if (!normalizedThreadId || !canSendMessage) return;
    try {
      const body = newMessage.trim();
      const mentionData = mentionsEnabled
        ? extractMentionsFromText(body, mentionLookup)
        : NO_MENTIONS;
      const confirmed = confirmMentionNotifications(mentionData, (userId) =>
        getDisplayNameForUser(usersById, userId),
      );
      if (!confirmed) return;
      const metadataJson = isMediaMode
        ? {
            url: mediaUrl.trim(),
            kind: messageKind,
            ...(mediaLabel.trim() ? { name: mediaLabel.trim() } : {}),
          }
        : null;
      const mentionFields = {
        mentionAll: mentionData.mentionAll,
        mentionedUserIds: mentionData.mentionedUserIds,
      };

      if (editingMessage) {
        await updateMessage({
          id: editingMessage.id,
          threadId: normalizedThreadId,
          body: body || null,
          metadataJson: {
            ...(asRecord(editingMessage.metadataJson) ?? {}),
            ...(metadataJson ?? {}),
            ...mentionFields,
          },
        }).unwrap();
        setEditingMessage(null);
      } else {
        const reply = replyToMessage
          ? buildReplyMetadata(replyToMessage, currentUserId, usersById)
          : null;
        if (hasText) {
          void outbox.enqueue({
            threadId: normalizedThreadId,
            body: body || null,
            messageType: isMediaMode ? messageKind : 'text',
            metadataJson: { ...(metadataJson ?? {}), ...(reply ?? {}), ...mentionFields },
            replyToMessageId: replyToMessage?.id ?? null,
          });
        }
        // Files follow the text as separate messages, in the order they were added.
        attachmentStore.dispatch({
          type: 'request-send',
          threadId: normalizedThreadId,
          reply:
            !hasText && reply && replyToMessage
              ? { replyToMessageId: replyToMessage.id, metadata: reply }
              : null,
        });
      }

      setNewMessage('');
      setMediaUrl('');
      setMediaLabel('');
      setReplyToMessage(null);
      setTyping(normalizedThreadId, false);
      refetchMessages();
    } catch (error) {
      toast.error(getApplicationErrorMessage(error, '') || 'Failed to send message.');
    }
  };

  const onInputKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    handleComposerKeyDown({
      event,
      mentions: {
        count: mentions.suggestions.length,
        move: mentions.move,
        dismiss: mentions.dismiss,
        pick: () => {
          const suggestion = mentions.suggestions[mentions.activeIndex] ?? mentions.suggestions[0];
          if (suggestion) mentions.insert(suggestion);
        },
      },
      hasContext: Boolean(editingMessage || replyToMessage),
      onCancelContext: cancelContext,
      onSendMessage,
    });
  };

  return {
    newMessage,
    setNewMessage,
    messageKind,
    setMessageKind,
    mediaUrl,
    setMediaUrl,
    mediaLabel,
    setMediaLabel,
    showMediaComposer,
    setShowMediaComposer,
    replyToMessage,
    setReplyToMessage,
    editingMessage,
    setEditingMessage,
    composerCaret: mentions.caret,
    setComposerCaret: mentions.setCaret,
    activeMentionIndex: mentions.activeIndex,
    mentionSuggestions: mentions.suggestions,
    isMentionMenuOpen: mentions.isOpen,
    isMediaMode,
    canSendMessage,
    composerInputRef,
    onMessageInputChange,
    insertMentionSuggestion: mentions.insert,
    onSendMessage,
    resolveMentionLabel: (handle: string) => resolveMentionLabel(handle, mentionLookup, usersById),
    resolveReplySenderLabel: (replyPreview: { sender?: string; senderUserId?: string | null }) =>
      resolveReplySenderLabel({
        sender: replyPreview.sender,
        senderUserId: replyPreview.senderUserId,
        currentUserId,
        usersById,
      }),
    onInputKeyDown,
    isSendingMessage,
    outbox,
  };
}
