import type { CommunicationMessage } from '@mobile/types/communication';

/** Applies a changed message from the server (edit, delete, reaction, pin, star) in place. */
export function mergeUpdatedMessage<T extends CommunicationMessage>(
  messages: T[],
  updated: CommunicationMessage,
): T[] {
  let changed = false;
  const next = messages.map((item) => {
    if (item.id !== updated.id) return item;
    changed = true;
    return { ...item, ...updated };
  });
  return changed ? next : messages;
}
