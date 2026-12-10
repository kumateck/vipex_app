import { useMemo } from 'react';
import {
  useListCommunicationChannelsQuery,
  type CommunicationChannel,
  type CommunicationThread,
} from '../../../api/communication.api';

/** The private text channel behind a channel thread, whose members can be managed. */
export function usePrivateThreadChannel(
  thread: CommunicationThread | null,
): CommunicationChannel | null {
  const isChannelThread = thread?.threadType === 'channel';
  const { data: channels = [] } = useListCommunicationChannelsQuery(
    { channelType: 'text' },
    { skip: !isChannelThread },
  );
  return useMemo(() => {
    if (!isChannelThread || !thread) return null;
    const channel = channels.find((item) => item.threadId === thread.id);
    return channel?.visibility === 'private' ? channel : null;
  }, [channels, isChannelThread, thread]);
}
