import type { CommunicationMessage } from '@mobile/types/communication';
import { useThreadCallsContext } from '../components/thread-calls-context';
import {
  callDurationLabel,
  callIdOfMessage,
  callOutcome,
  callOutcomeLabel,
  statusWord,
} from '../utils/call-history';

function metadataOf(message: CommunicationMessage): Record<string, unknown> {
  const value = message.metadataJson;
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

/**
 * What a chat call card says: the call's live outcome from the conversation's calls (falling
 * back to the status saved in the message), and Join while a group call is still going on.
 */
export function useCallCard(message: CommunicationMessage, mine: boolean) {
  const threadCalls = useThreadCallsContext();
  const metadata = metadataOf(message);
  const isVideo = metadata.callType === 'video' || metadata.type === 'video';
  const callId = callIdOfMessage(metadata);
  const call = callId ? threadCalls?.callById.get(callId) : undefined;
  const joinable = Boolean(threadCalls?.canJoin(call));
  const outcome = call ? callOutcome(call, !mine, threadCalls?.now ?? Date.now()) : null;
  const duration = call ? callDurationLabel(call.startedAt, call.endedAt) : null;
  const summary = outcome
    ? [callOutcomeLabel(outcome, !mine), duration].filter(Boolean).join(' · ')
    : statusWord(typeof metadata.status === 'string' ? metadata.status : '');
  return {
    title: isVideo ? 'Video call' : 'Voice call',
    subtitle: joinable ? 'Ongoing — tap Join to take part' : summary,
    isVideo,
    missed: outcome === 'missed' || outcome === 'declined',
    onJoin: joinable && call && threadCalls ? () => threadCalls.join(call) : null,
  };
}
