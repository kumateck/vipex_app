import type { CommunicationUnreadCount } from '@mobile/types/communication';

/** Total unread messages across conversations (negative or missing counts count as 0). */
export function unreadTotal(rows: readonly CommunicationUnreadCount[]): number {
  let total = 0;
  for (const row of rows) total += Math.max(0, row.unreadCount || 0);
  return total;
}
