import { useCallback, useState } from 'react';
import { GroupInfoPanel } from '../../../group-chat';
import { useCommunicationModules } from '../../../hooks/use-communication-modules';
import { ChatOutbox } from './chat-outbox';
import { ChatConversationHeader } from './chat-conversation-header';
import { PageError } from '@/shared/layout';
import { useAuthStore } from '@/stores/auth-store';
import type { CommunicationMessage } from '../../../api/communication.api';
import { ChatMessageContext } from '../hooks/use-chat-message-context';
import { RecorderDialog } from '../recorder-dialog';
import { UploadAttachmentDialog } from '../upload-attachment-dialog';
import { useChatConversation } from '../hooks/use-chat-conversation';
import { useChatConversationInfo } from '../hooks/use-chat-conversation-info';
import { useChatThreadActions } from '../hooks/use-chat-thread-actions';
import { useChatThreadComposer } from '../hooks/use-chat-thread-composer';
import { useChatThreadData } from '../hooks/use-chat-thread-data';
import { useChatThreadUpload } from '../hooks/use-chat-thread-upload';
import { ChatConversationOverlays } from './chat-conversation-overlays';
import { ChatPinnedBar } from './chat-pinned-bar';
import { ChatSelectionBar } from './chat-selection-bar';
import { ChatThreadComposer } from './chat-thread-composer';
import { ChatFileDropZone } from '../../../composer';
import { ChatThreadMessages } from './chat-thread-messages';
import { ChannelMembersDialog } from '../dialogs/channel-members-dialog';
import { usePrivateThreadChannel } from '../hooks/use-thread-channel';

export function CommunicationChatThreadDetail({ threadId }: { threadId: string }) {
  const currentUserId = useAuthStore((state) => state.user?.id ?? '');
  const normalizedThreadId = threadId.trim();
  const [groupInfoOpen, setGroupInfoOpen] = useState(false);
  const [membersOpen, setMembersOpen] = useState(false);
  const { calls: callsEnabled } = useCommunicationModules();

  const data = useChatThreadData({ normalizedThreadId, currentUserId });
  const composer = useChatThreadComposer({
    normalizedThreadId,
    currentUserId,
    userOptions: data.userOptions,
    mentionsEnabled: data.selectedThread?.threadType !== 'direct',
    usersById: data.usersById,
    setTyping: data.setTyping,
    refetchMessages: data.refetchMessages,
  });
  const actions = useChatThreadActions({
    normalizedThreadId,
    selectedThread: data.selectedThread,
    refetchMessages: data.refetchMessages,
  });
  const upload = useChatThreadUpload({
    normalizedThreadId,
    refetchMessages: data.refetchMessages,
    setTyping: data.setTyping,
  });

  const { setReplyToMessage, setEditingMessage, setNewMessage } = composer;
  const onReplyMessage = useCallback(
    (message: CommunicationMessage) => {
      setReplyToMessage(message);
      setEditingMessage(null);
    },
    [setEditingMessage, setReplyToMessage],
  );
  const onEditMessage = useCallback(
    (message: CommunicationMessage) => {
      setEditingMessage(message);
      setNewMessage(message.body ?? '');
      setReplyToMessage(null);
    },
    [setEditingMessage, setNewMessage, setReplyToMessage],
  );

  const info = useChatConversationInfo({
    thread: data.selectedThread,
    messages: data.messages,
    usersById: data.usersById,
    currentUserId,
  });
  const isGroupThread = data.selectedThread?.threadType === 'group';
  const privateChannel = usePrivateThreadChannel(data.selectedThread);
  const conversation = useChatConversation({
    threadId: normalizedThreadId,
    currentUserId,
    isGroupLike: info.isGroupLike,
    sharedPins: isGroupThread,
    messages: data.messages,
    usersById: data.usersById,
    threadCalls: data.threadCalls,
    nowTs: data.nowTs,
    resolveMentionLabel: composer.resolveMentionLabel,
    resolveReplySenderLabel: composer.resolveReplySenderLabel,
    onReply: onReplyMessage,
    onEdit: onEditMessage,
    onDelete: actions.onDeleteMessage,
    onToggleFlag: actions.onToggleFlag,
    onReact: actions.onQuickReact,
    onOpenVideo: upload.onOpenVideoAttachment,
  });
  const { selection, flagged } = conversation;
  const canStartCall = callsEnabled && Boolean(data.selectedThread);

  return (
    <section className="bg-chat-panel flex h-[calc(100svh-4rem)] min-h-0 w-full min-w-0 flex-col overflow-hidden md:h-full">
      <ChatConversationHeader
        info={info}
        isConnected={data.isSocketConnected}
        isSearching={conversation.isSearching}
        search={conversation.search}
        selectionActive={selection.active}
        onSearchChange={conversation.setSearch}
        onToggleSearch={conversation.toggleSearch}
        onToggleSelection={() => (selection.active ? selection.cancel() : selection.start())}
        onShowPinned={() => flagged.setPanel('pinned')}
        onShowStarred={() => flagged.setPanel('starred')}
        onAudioCall={canStartCall ? () => void actions.onCreateCallBubble('audio') : undefined}
        onVideoCall={canStartCall ? () => void actions.onCreateCallBubble('video') : undefined}
        onInfo={isGroupThread ? () => setGroupInfoOpen(true) : undefined}
        onManageMembers={privateChannel ? () => setMembersOpen(true) : undefined}
      />
      {isGroupThread ? (
        <GroupInfoPanel
          threadId={normalizedThreadId}
          open={groupInfoOpen}
          onOpenChange={setGroupInfoOpen}
        />
      ) : null}
      <ChatPinnedBar
        message={flagged.activePin}
        position={flagged.pinPosition}
        total={flagged.pinnedMessages.length}
        senderLabel={conversation.senderLabel}
        onShow={(message) => {
          conversation.contextValue.onJumpToMessage(message.id);
          flagged.nextPin();
        }}
        onOpenList={() => flagged.setPanel('pinned')}
      />

      {data.messagesError && !data.messages.length ? (
        <div className="shrink-0 px-3 pt-3 sm:px-5">
          <PageError
            title="This conversation could not be loaded"
            error={data.messagesError}
            onRetry={() => void data.refetchMessages()}
          />
        </div>
      ) : null}
      <ChatFileDropZone
        threadId={normalizedThreadId}
        disabled={selection.active}
        className="flex min-h-0 flex-1 flex-col"
      >
        <ChatMessageContext value={conversation.contextValue}>
          <ChatThreadMessages
            messagesViewportRef={data.messagesViewportRef}
            onMessagesScroll={data.onMessagesScroll}
            isLoadingOlder={data.isLoadingOlder}
            isLoadingMessages={data.isLoadingMessages}
            hasMoreOlder={data.hasMoreOlder}
            isFiltered={conversation.isFiltered}
            rows={conversation.rows}
            typingUserLabels={data.typingUserLabels}
          />
        </ChatMessageContext>
      </ChatFileDropZone>

      {selection.active ? (
        <ChatSelectionBar
          count={selection.selectedMessages.length}
          canForward={selection.selectedMessages.length > 0}
          canCopy={selection.selectedMessages.some((message) => message.body?.trim())}
          onCancel={selection.cancel}
          onCopy={() => conversation.copyText(selection.selectedMessages)}
          onForward={() => conversation.forward.openForward(selection.selectedMessages)}
          onStar={() => void conversation.starSelected()}
        />
      ) : (
        <>
          <ChatOutbox outbox={composer.outbox} messages={data.messages} />
          <ChatThreadComposer
            normalizedThreadId={normalizedThreadId}
            currentUserId={currentUserId}
            replyToMessage={composer.replyToMessage}
            setReplyToMessage={composer.setReplyToMessage}
            editingMessage={composer.editingMessage}
            setEditingMessage={composer.setEditingMessage}
            usersById={data.usersById}
            showMediaComposer={composer.showMediaComposer}
            setShowMediaComposer={composer.setShowMediaComposer}
            messageKind={composer.messageKind}
            setMessageKind={composer.setMessageKind}
            mediaUrl={composer.mediaUrl}
            setMediaUrl={composer.setMediaUrl}
            mediaLabel={composer.mediaLabel}
            setMediaLabel={composer.setMediaLabel}
            isSendingMessage={composer.isSendingMessage}
            openFilePicker={upload.openFilePicker}
            onOpenCallDialog={() => actions.setIsCallDialogOpen(true)}
            onOpenMeetingDialog={() => actions.setIsMeetingDialogOpen(true)}
            onRecordAudio={() => void upload.recording.onRecordMedia('audio')}
            onRecordVideo={() => void upload.recording.onRecordMedia('video')}
            isMentionMenuOpen={composer.isMentionMenuOpen}
            mentionSuggestions={composer.mentionSuggestions}
            activeMentionIndex={composer.activeMentionIndex}
            insertMentionSuggestion={composer.insertMentionSuggestion}
            composerInputRef={composer.composerInputRef}
            newMessage={composer.newMessage}
            setComposerCaret={composer.setComposerCaret}
            onMessageInputChange={composer.onMessageInputChange}
            onInputBlur={() => {
              if (normalizedThreadId) data.setTyping(normalizedThreadId, false);
            }}
            onInputKeyDown={composer.onInputKeyDown}
            canSendMessage={composer.canSendMessage}
            onSendMessage={() => void composer.onSendMessage()}
            isPreparingRecording={upload.recording.isPreparingRecording}
          />
        </>
      )}

      <UploadAttachmentDialog
        open={upload.isUploadDialogOpen}
        onOpenChange={(open) =>
          open ? upload.setIsUploadDialogOpen(true) : upload.clearPendingUpload()
        }
        pendingUpload={upload.pendingUpload}
        onFilesChange={upload.onPickFilesFromDrop}
        accept={upload.filePickerAccept}
        isUploadingFile={upload.isUploadingFile}
        isSendingMessage={upload.isSendingUploadedMessage}
        uploadCaption={upload.uploadCaption}
        onUploadCaptionChange={upload.setUploadCaption}
        onCancel={upload.clearPendingUpload}
        onUpload={() => void upload.onUploadPickedFile()}
      />

      <RecorderDialog
        open={upload.recording.isRecorderDialogOpen}
        onOpenChange={(open) =>
          open
            ? upload.recording.setIsRecorderDialogOpen(true)
            : upload.recording.closeRecorderDialog()
        }
        recordingMode={upload.recording.recordingMode}
        isRecording={upload.recording.isRecording}
        recordingElapsedSec={upload.recording.recordingElapsedSec}
        recorderPreviewRef={upload.recording.recorderPreviewRef}
        isPreparingRecording={upload.recording.isPreparingRecording}
        onCancel={() => upload.recording.closeRecorderDialog()}
        onStopRecording={upload.recording.onStopRecording}
      />

      <ChannelMembersDialog
        channel={membersOpen ? privateChannel : null}
        onClose={() => setMembersOpen(false)}
      />

      <ChatConversationOverlays
        threads={data.threads}
        usersById={data.usersById}
        currentUserId={currentUserId}
        upload={upload}
        actions={actions}
        conversation={conversation}
      />
    </section>
  );
}
