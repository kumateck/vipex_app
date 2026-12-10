import { formatDayLabel, toDayKey } from '@mobile/features/communication/utils/thread-time';
import type { ConversationMessage, TimelineRow } from '../types/conversation.types';

/** Messages from one sender less than this far apart are drawn as one group of bubbles. */
export const CLUSTER_GAP_MS = 5 * 60 * 1000;

function timeOf(message: ConversationMessage) {
  const value = message.createdAt ? Date.parse(message.createdAt) : NaN;
  return Number.isFinite(value) ? value : null;
}

function sameCluster(a: ConversationMessage, b: ConversationMessage) {
  if (!a.senderUserId || a.senderUserId !== b.senderUserId) return false;
  if (toDayKey(a.createdAt) !== toDayKey(b.createdAt)) return false;
  const ta = timeOf(a);
  const tb = timeOf(b);
  return ta !== null && tb !== null && Math.abs(tb - ta) <= CLUSTER_GAP_MS;
}

/** Day chips plus messages (duplicates dropped), each marked with its place in its cluster. */
export function buildTimeline(messages: ConversationMessage[]): TimelineRow[] {
  const seen = new Set<string>();
  const unique = messages
    .filter((message) => {
      if (!message?.id || seen.has(message.id)) return false;
      seen.add(message.id);
      return true;
    })
    // Oldest first; messages without a time (still sending) stay at the end in their order.
    .map((message, index) => ({ message, index, time: timeOf(message) ?? Infinity }))
    .sort((a, b) => a.time - b.time || a.index - b.index)
    .map((entry) => entry.message);
  const rows: TimelineRow[] = [];
  let lastDay = '';
  unique.forEach((message, index) => {
    const day = toDayKey(message.createdAt);
    if (day !== lastDay) {
      rows.push({ type: 'day', key: `day-${day}`, label: formatDayLabel(message.createdAt) });
      lastDay = day;
    }
    const previous = unique[index - 1];
    const next = unique[index + 1];
    rows.push({
      type: 'message',
      key: `message-${message.id}`,
      message,
      firstInCluster: !previous || !sameCluster(previous, message),
      lastInCluster: !next || !sameCluster(message, next),
    });
  });
  return rows;
}
