import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { useListUserOptionsQuery } from '@/features/users/api/users.api';
import { getErrorMessage as getApplicationErrorMessage } from '@/lib/TheAduseiErrorResponse';
import {
  useAddCommunicationChannelParticipantsMutation,
  useGetCommunicationChannelByIdQuery,
  useRemoveCommunicationChannelParticipantMutation,
  type CommunicationChannel,
} from '../../../api/communication.api';

export type ChannelMemberOption = { id: string; label: string; subLabel?: string };

/** Loads a private channel's members and saves additions and removals. */
export function useChannelMembers(channel: CommunicationChannel | null, onDone: () => void) {
  const { data: userOptions = [] } = useListUserOptionsQuery(undefined, { skip: !channel });
  const { data: details } = useGetCommunicationChannelByIdQuery(
    { id: channel?.id ?? '' },
    { skip: !channel },
  );
  const [addParticipants, { isLoading: isAdding }] =
    useAddCommunicationChannelParticipantsMutation();
  const [removeParticipant, { isLoading: isRemoving }] =
    useRemoveCommunicationChannelParticipantMutation();
  const [memberIds, setMemberIds] = useState<string[]>([]);

  useEffect(() => {
    setMemberIds(details?.participantUserIds ?? []);
  }, [details?.participantUserIds]);

  const options = useMemo<ChannelMemberOption[]>(
    () =>
      userOptions.map((option) => ({
        id: option.id,
        label: option.fullname || option.email || option.id,
        subLabel: option.email,
      })),
    [userOptions],
  );

  const save = useCallback(async () => {
    if (!channel || !details) return;
    const initial = new Set(details.participantUserIds ?? []);
    const next = new Set(memberIds);
    const toAdd = memberIds.filter((id) => !initial.has(id));
    const toRemove = [...initial].filter((id) => !next.has(id));
    try {
      if (toAdd.length) {
        await addParticipants({ id: channel.id, participantUserIds: toAdd }).unwrap();
      }
      for (const userId of toRemove) {
        await removeParticipant({ id: channel.id, userId }).unwrap();
      }
      toast.success('Channel members updated');
      onDone();
    } catch (error) {
      toast.error(getApplicationErrorMessage(error, '') || 'Failed to update channel members');
    }
  }, [addParticipants, channel, details, memberIds, onDone, removeParticipant]);

  return {
    options,
    memberIds,
    setMemberIds,
    save,
    isSaving: isAdding || isRemoving,
    isReady: Boolean(details),
  };
}
