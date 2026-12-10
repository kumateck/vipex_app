import { getErrorMessage as getApplicationErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useRef, useState } from 'react';
import { toast } from 'sonner';
import {
  type CommunicationMessage,
  type CommunicationThread,
  useCreateCommunicationCallMutation,
  useCreateCommunicationMessageMutation,
  useDeleteCommunicationMessageMutation,
  useToggleCommunicationMessageFlagMutation,
  useToggleCommunicationMessageReactionMutation,
} from '../../../api/communication.api';
import { requireMicrophone, useCallWorkspaceStore } from '../../../call-workspace';

type UseChatThreadActionsParams = {
  normalizedThreadId: string;
  selectedThread: CommunicationThread | null;
  refetchMessages: () => void;
};

export function useChatThreadActions({
  normalizedThreadId,
  selectedThread,
  refetchMessages,
}: UseChatThreadActionsParams) {
  const [isMeetingDialogOpen, setIsMeetingDialogOpen] = useState(false);
  const [meetingTitle, setMeetingTitle] = useState('');
  const [meetingLink, setMeetingLink] = useState('');
  const [meetingStartAt, setMeetingStartAt] = useState<Date | undefined>(undefined);
  const [meetingReminderMinutes, setMeetingReminderMinutes] = useState('15');
  const [isCallDialogOpen, setIsCallDialogOpen] = useState(false);
  const [createCallType, setCreateCallType] = useState<'audio' | 'video'>('audio');
  const startingCall = useRef(false);

  const [createMessage] = useCreateCommunicationMessageMutation();
  const [deleteMessage] = useDeleteCommunicationMessageMutation();
  const [toggleMessageFlag] = useToggleCommunicationMessageFlagMutation();
  const [toggleMessageReaction] = useToggleCommunicationMessageReactionMutation();
  const [createCall, { isLoading: isCreatingCall }] = useCreateCommunicationCallMutation();

  const onDeleteMessage = async (message: CommunicationMessage) => {
    if (!normalizedThreadId) return;
    try {
      await deleteMessage({ id: message.id, threadId: normalizedThreadId }).unwrap();
      toast.success('Message deleted');
      refetchMessages();
    } catch (error) {
      toast.error(getApplicationErrorMessage(error, '') || 'Failed to delete message.');
    }
  };

  const onToggleFlag = async (
    message: CommunicationMessage,
    flag: 'pinnedByUserIds' | 'starredByUserIds',
    enabled: boolean,
  ) => {
    if (!normalizedThreadId) return;
    try {
      await toggleMessageFlag({
        id: message.id,
        threadId: normalizedThreadId,
        flag,
        enabled,
      }).unwrap();
      refetchMessages();
    } catch (error) {
      toast.error(getApplicationErrorMessage(error, '') || 'Failed to update message flag.');
    }
  };

  /** Same emoji again removes your reaction; another emoji replaces it. */
  const onQuickReact = async (message: CommunicationMessage, emoji: string, enabled = true) => {
    if (!normalizedThreadId) return;
    try {
      await toggleMessageReaction({
        id: message.id,
        threadId: normalizedThreadId,
        emoji,
        enabled,
      }).unwrap();
      refetchMessages();
    } catch (error) {
      toast.error(getApplicationErrorMessage(error, '') || 'Failed to update reaction.');
    }
  };

  const onCreateCallBubble = async (callType = createCallType) => {
    if (!normalizedThreadId || !selectedThread || startingCall.current) return;
    if (useCallWorkspaceStore.getState().active) {
      toast.error('Leave your current call before starting another.');
      return;
    }
    startingCall.current = true;
    try {
      await requireMicrophone();
      const call = await createCall({
        threadId: normalizedThreadId,
        callType,
      }).unwrap();
      useCallWorkspaceStore.getState().open({ callId: call.id, autoJoin: true });
      setIsCallDialogOpen(false);
      await createMessage({
        threadId: normalizedThreadId,
        messageType: 'call',
        body: null,
        metadataJson: {
          callId: call.id,
          status: call.status,
          callType: call.callType,
          scope: selectedThread.threadType,
          startedAt: call.startedAt ?? call.createdAt,
        },
      }).unwrap();
      toast.success('Call started');
      refetchMessages();
    } catch (error) {
      toast.error(getApplicationErrorMessage(error, '') || 'Failed to start call.');
    } finally {
      startingCall.current = false;
    }
  };

  const onCreateMeetingBubble = async () => {
    if (!normalizedThreadId || !meetingTitle.trim()) {
      toast.error('Meeting title is required.');
      return;
    }
    try {
      await createMessage({
        threadId: normalizedThreadId,
        messageType: 'meeting',
        body: null,
        metadataJson: {
          title: meetingTitle.trim(),
          link: meetingLink.trim() || null,
          startsAt: meetingStartAt ? meetingStartAt.toISOString() : null,
          reminderMinutes: Number.isFinite(Number(meetingReminderMinutes))
            ? Math.max(0, Number(meetingReminderMinutes))
            : 0,
          participantCount: selectedThread?.participantCount ?? null,
          scope: selectedThread?.threadType ?? 'thread',
        },
      }).unwrap();
      setIsMeetingDialogOpen(false);
      setMeetingTitle('');
      setMeetingLink('');
      setMeetingStartAt(undefined);
      setMeetingReminderMinutes('15');
      toast.success('Meeting bubble created');
      refetchMessages();
    } catch (error) {
      toast.error(getApplicationErrorMessage(error, '') || 'Failed to create meeting bubble.');
    }
  };

  return {
    isMeetingDialogOpen,
    setIsMeetingDialogOpen,
    meetingTitle,
    setMeetingTitle,
    meetingLink,
    setMeetingLink,
    meetingStartAt,
    setMeetingStartAt,
    meetingReminderMinutes,
    setMeetingReminderMinutes,
    isCallDialogOpen,
    setIsCallDialogOpen,
    createCallType,
    setCreateCallType,
    onDeleteMessage,
    onToggleFlag,
    onQuickReact,
    onCreateCallBubble,
    onCreateMeetingBubble,
    isCreatingCall,
  };
}
