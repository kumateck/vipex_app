import type { CommunicationMessage } from '../../../api/communication.api';
import { formatDayLabel, getDayKey } from './communication-chat-thread-detail-message';

export type ClusterPosition = 'single' | 'first' | 'middle' | 'last';
export type SenderTone = 1 | 2 | 3 | 4 | 5 | 6;
export type ReadReceiptState = 'sent' | 'read';

export type TranscriptRow = {
  message: CommunicationMessage;
  dayLabel: string | null;
  cluster: ClusterPosition;
  isOwn: boolean;
};

/** Consecutive messages from one sender within this window share a bubble cluster. */
const CLUSTER_WINDOW_MS = 5 * 60 * 1000;
/** Event bubbles stand alone, like Dodo's call and system rows. */
const STANDALONE_TYPES = new Set(['call', 'meeting', 'system']);

function timeOf(message: CommunicationMessage | undefined) {
  const time = message?.createdAt ? new Date(message.createdAt).getTime() : Number.NaN;
  return Number.isFinite(time) ? time : null;
}

function joinsCluster(previous: CommunicationMessage | undefined, next: CommunicationMessage) {
  if (!previous || previous.senderUserId !== next.senderUserId) return false;
  if (STANDALONE_TYPES.has(previous.messageType) || STANDALONE_TYPES.has(next.messageType)) {
    return false;
  }
  if (getDayKey(previous.createdAt) !== getDayKey(next.createdAt)) return false;
  const before = timeOf(previous);
  const after = timeOf(next);
  return before !== null && after !== null && after - before <= CLUSTER_WINDOW_MS;
}

/** Adds day chips and cluster positions; the first bubble of a cluster carries the tail. */
export function buildTranscriptRows(
  messages: CommunicationMessage[],
  currentUserId: string,
): TranscriptRow[] {
  return messages.map((message, index) => {
    const previous = messages[index - 1];
    const next = messages[index + 1];
    const dayKey = getDayKey(message.createdAt);
    const startsDay = Boolean(dayKey) && dayKey !== getDayKey(previous?.createdAt);
    const joinsPrevious = !startsDay && joinsCluster(previous, message);
    const joinsNext = next ? joinsCluster(message, next) : false;
    const cluster: ClusterPosition = joinsPrevious
      ? joinsNext
        ? 'middle'
        : 'last'
      : joinsNext
        ? 'first'
        : 'single';
    return {
      message,
      dayLabel: startsDay ? formatDayLabel(message.createdAt) : null,
      cluster,
      isOwn: Boolean(currentUserId && message.senderUserId === currentUserId),
    };
  });
}

/** Stable sender hue from the six chat sender tokens. */
export function senderToneFor(value: string): SenderTone {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
  }
  return ((hash % 6) + 1) as SenderTone;
}

export const SENDER_TONE_CLASS: Record<SenderTone, string> = {
  1: 'text-sender-1',
  2: 'text-sender-2',
  3: 'text-sender-3',
  4: 'text-sender-4',
  5: 'text-sender-5',
  6: 'text-sender-6',
};

/**
 * An own message is read once every other member has read up to (or past) its time.
 * Members without a read position have not read it yet.
 */
export function readReceiptFor(
  message: CommunicationMessage,
  readPositions: Array<{ lastReadMessageAt: string | null }>,
): ReadReceiptState {
  const sentAt = timeOf(message);
  if (sentAt === null || !readPositions.length) return 'sent';
  const allRead = readPositions.every((position) => {
    const readAt = position.lastReadMessageAt
      ? new Date(position.lastReadMessageAt).getTime()
      : NaN;
    return Number.isFinite(readAt) && readAt >= sentAt;
  });
  return allRead ? 'read' : 'sent';
}

const URL_PATTERN = /\bhttps?:\/\/[^\s<>()]+[^\s<>().,!?;:'"]/i;

/** First web link in a text message, for the link preview card. */
export function firstLinkIn(body: string | null | undefined): URL | null {
  const match = body ? URL_PATTERN.exec(body) : null;
  if (!match) return null;
  try {
    const url = new URL(match[0]);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url : null;
  } catch {
    return null;
  }
}
