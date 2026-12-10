import { useCallback } from 'react';
import type { UserOption } from '@/features/users/api/users.api';
import type { CommunicationThread } from '../../../api/communication.api';
import { CreateCallBubbleDialog } from '../create-call-bubble-dialog';
import { ReportMessageDialog } from '../../../moderation/dialogs/report-message-dialog';
import { ForwardMessagesDialog } from '../dialogs/forward-messages-dialog';
import type { useChatConversation } from '../hooks/use-chat-conversation';
import type { useChatThreadActions } from '../hooks/use-chat-thread-actions';
import type { useChatThreadUpload } from '../hooks/use-chat-thread-upload';
import { ScheduleMeetingBubbleDialog } from '../schedule-meeting-bubble-dialog';
import { VideoPlayerDialog } from '../video-player-dialog';
import { ChatFlaggedMessagesSheet } from './chat-flagged-messages-sheet';
import { ChatImageGalleryViewer } from './chat-image-gallery-viewer';

type ChatConversationOverlaysProps = {
  threads: CommunicationThread[];
  usersById: Map<string, UserOption>;
  currentUserId: string;
  upload: ReturnType<typeof useChatThreadUpload>;
  actions: ReturnType<typeof useChatThreadActions>;
  conversation: ReturnType<typeof useChatConversation>;
};

/** Dialogs and side panels opened from the header, bubbles and selection bar. */
export function ChatConversationOverlays({
  threads,
  usersById,
  currentUserId,
  upload,
  actions,
  conversation,
}: ChatConversationOverlaysProps) {
  const { flagged, forward, report } = conversation;
  const threadLabel = useCallback(
    (thread: CommunicationThread) => {
      if (thread.threadType === 'direct' && thread.directPeerUserId) {
        return usersById.get(thread.directPeerUserId)?.fullname || thread.title || 'Direct chat';
      }
      return thread.title?.trim() || (thread.threadType === 'group' ? 'Group' : 'Conversation');
    },
    [usersById],
  );
  const forwardTargets = threads.filter(
    (thread) => thread.threadType !== 'direct' || thread.directPeerUserId !== currentUserId,
  );

  return (
    <>
      <ChatImageGalleryViewer
        gallery={conversation.gallery}
        usersById={usersById}
        currentUserId={currentUserId}
      />
      {forward.isForwardOpen ? (
        <ForwardMessagesDialog
          open
          messageCount={forward.forwardMessages.length}
          threads={forwardTargets}
          threadLabel={threadLabel}
          isForwarding={forward.isForwarding}
          onOpenChange={(open) => (open ? undefined : forward.closeForward())}
          onForward={(threadIds) => void forward.submitForward(threadIds)}
        />
      ) : null}

      {report.isOpen ? (
        <ReportMessageDialog
          isReporting={report.isReporting}
          onOpenChange={(open) => (open ? undefined : report.closeReport())}
          onSubmit={(reason, note) => void report.submitReport(reason, note)}
        />
      ) : null}

      <ChatFlaggedMessagesSheet
        panel={flagged.panel}
        messages={flagged.panelMessages}
        isLoading={flagged.isPanelLoading}
        sharedPins={conversation.contextValue.sharedPins}
        senderLabel={conversation.senderLabel}
        onOpenChange={(open) => (open ? undefined : flagged.setPanel(null))}
        onShow={(message) => {
          flagged.setPanel(null);
          conversation.contextValue.onJumpToMessage(message.id);
        }}
        onRemove={(message) =>
          conversation.toggleFlag(
            message,
            flagged.panel === 'starred' ? 'starredByUserIds' : 'pinnedByUserIds',
          )
        }
      />

      <VideoPlayerDialog
        open={upload.isVideoPlayerDialogOpen}
        onOpenChange={(open) => {
          upload.setIsVideoPlayerDialogOpen(open);
          if (!open) upload.setActiveVideoAttachment(null);
        }}
        activeVideoAttachment={upload.activeVideoAttachment}
      />

      <CreateCallBubbleDialog
        open={actions.isCallDialogOpen}
        onOpenChange={actions.setIsCallDialogOpen}
        createCallType={actions.createCallType}
        onCreateCallTypeChange={actions.setCreateCallType}
        onCancel={() => actions.setIsCallDialogOpen(false)}
        onCreate={() => void actions.onCreateCallBubble()}
        isCreatingCall={actions.isCreatingCall}
      />

      <ScheduleMeetingBubbleDialog
        open={actions.isMeetingDialogOpen}
        onOpenChange={actions.setIsMeetingDialogOpen}
        meetingTitle={actions.meetingTitle}
        onMeetingTitleChange={actions.setMeetingTitle}
        meetingLink={actions.meetingLink}
        onMeetingLinkChange={actions.setMeetingLink}
        meetingStartAt={actions.meetingStartAt}
        onMeetingStartAtChange={actions.setMeetingStartAt}
        meetingReminderMinutes={actions.meetingReminderMinutes}
        onMeetingReminderMinutesChange={actions.setMeetingReminderMinutes}
        onCancel={() => actions.setIsMeetingDialogOpen(false)}
        onCreate={() => void actions.onCreateMeetingBubble()}
      />
    </>
  );
}
