import type { ComposerAttachment } from '../types/composer.types';
import { attachmentQueueReducer, type AttachmentQueueAction } from '../utils/attachment-queue';

/**
 * One queue for every thread, kept outside React so uploads that are already running finish
 * (and stay in the tray) when the person opens another conversation and comes back.
 */
let items: readonly ComposerAttachment[] = [];
const listeners = new Set<() => void>();

export const attachmentStore = {
  getSnapshot: () => items,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  dispatch(action: AttachmentQueueAction) {
    const next = attachmentQueueReducer(items, action);
    if (next === items) return;
    items = next;
    for (const listener of listeners) listener();
  },
  get(id: string) {
    return items.find((item) => item.id === id) ?? null;
  },
};
