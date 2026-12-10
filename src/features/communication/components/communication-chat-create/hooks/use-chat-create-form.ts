import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useListUserOptionsQuery } from '@/features/users/api/users.api';
import { getErrorMessage as getApplicationErrorMessage } from '@/lib/TheAduseiErrorResponse';
import {
  useCreateCommunicationChannelMutation,
  useCreateCommunicationThreadMutation,
} from '../../../api/communication.api';
import { useChatCreateDefaults } from './use-chat-create-defaults';

export type ThreadTypeCreate = 'direct' | 'group' | 'channel';

export function asThreadType(value: string): ThreadTypeCreate {
  if (value === 'direct' || value === 'group' || value === 'channel') return value;
  return 'direct';
}

const CHAT_HOME = '/communication/chat';

/** New conversation or channel: field state, validation messages and the create calls. */
export function useChatCreateForm() {
  const navigate = useNavigate();
  const defaults = useChatCreateDefaults();
  const [target, setTarget] = useState<'conversation' | 'channel'>(defaults.target);
  const [threadType, setThreadType] = useState<ThreadTypeCreate>(defaults.threadType);
  const [threadTitle, setThreadTitle] = useState('');
  const [threadParticipantIds, setThreadParticipantIds] = useState<string[]>(
    defaults.participantUserIds,
  );
  const [channelName, setChannelName] = useState('');
  const [channelDescription, setChannelDescription] = useState('');
  const [channelType, setChannelType] = useState<'text' | 'voice'>(defaults.channelType);
  const [channelVisibility, setChannelVisibility] = useState<'public' | 'private'>('public');
  const [channelParticipantIds, setChannelParticipantIds] = useState<string[]>([]);
  const { data: userOptions = [] } = useListUserOptionsQuery();
  const [createThread, { isLoading: isCreatingThread }] = useCreateCommunicationThreadMutation();
  const [createChannel, { isLoading: isCreatingChannel }] = useCreateCommunicationChannelMutation();

  const userTransferItems = useMemo(
    () => userOptions.map((o) => ({ id: o.id, label: o.fullname, subLabel: o.email })),
    [userOptions],
  );

  const createConversation = async () => {
    if (!threadParticipantIds.length) {
      toast.error('Select at least one participant.');
      return;
    }
    try {
      const created = await createThread({
        threadType,
        title: threadTitle.trim() || null,
        participantUserIds: threadParticipantIds,
      }).unwrap();
      toast.success('Thread created.');
      navigate(`${CHAT_HOME}/${created.id}`);
    } catch (error) {
      toast.error(getApplicationErrorMessage(error, '') || 'Failed to create thread.');
    }
  };

  const isPrivate = channelVisibility === 'private';
  const createChannelNow = async () => {
    if (!channelName.trim()) {
      toast.error('Channel name is required.');
      return;
    }
    if (isPrivate && !channelParticipantIds.length) {
      toast.error('Select participants for a private channel.');
      return;
    }
    try {
      const created = await createChannel({
        name: channelName.trim(),
        description: channelDescription.trim() || null,
        channelType,
        visibility: channelVisibility,
        participantUserIds: isPrivate ? channelParticipantIds : undefined,
        isCallEnabled: channelType === 'voice',
      }).unwrap();
      toast.success('Channel created.');
      navigate(
        created.channelType === 'text' && created.threadId
          ? `${CHAT_HOME}/${created.threadId}`
          : CHAT_HOME,
      );
    } catch (error) {
      toast.error(getApplicationErrorMessage(error, '') || 'Failed to create channel.');
    }
  };

  const isConversation = target === 'conversation';
  return {
    target,
    setTarget,
    isConversation,
    conversation: { threadType, setThreadType, threadTitle, setThreadTitle },
    channel: {
      channelType,
      setChannelType,
      channelVisibility,
      setChannelVisibility,
      channelName,
      setChannelName,
      channelDescription,
      setChannelDescription,
      isPrivate,
    },
    participants: isConversation
      ? { ids: threadParticipantIds, setIds: setThreadParticipantIds }
      : { ids: channelParticipantIds, setIds: setChannelParticipantIds },
    showParticipants: isConversation || isPrivate,
    userTransferItems,
    chooseGroup: () => navigate(`${CHAT_HOME}/create?target=group`),
    cancel: () => navigate(CHAT_HOME),
    submit: () => void (isConversation ? createConversation() : createChannelNow()),
    isBusy: isConversation ? isCreatingThread : isCreatingChannel,
    canSubmit: isConversation
      ? threadParticipantIds.length > 0 && !isCreatingThread
      : Boolean(channelName.trim()) &&
        !isCreatingChannel &&
        (!isPrivate || channelParticipantIds.length > 0),
  };
}

export type ChatCreateForm = ReturnType<typeof useChatCreateForm>;
