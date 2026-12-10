import { ListOrdered, Pin } from 'lucide-react';
import type { CommunicationMessage } from '../../../api/communication.api';
import { messagePreviewText } from '../utils/message-preview';

type ChatPinnedBarProps = {
  message: CommunicationMessage | undefined;
  position: number;
  total: number;
  senderLabel: (message: CommunicationMessage) => string;
  onShow: (message: CommunicationMessage) => void;
  onOpenList: () => void;
};

/** Pinned message strip under the header; click to jump and step through older pins. */
export function ChatPinnedBar({
  message,
  position,
  total,
  senderLabel,
  onShow,
  onOpenList,
}: ChatPinnedBarProps) {
  if (!message) return null;
  return (
    <div className="bg-chat-panel border-chat-divider flex shrink-0 items-center gap-2 border-b pr-2">
      <button
        type="button"
        onClick={() => onShow(message)}
        className="hover:bg-muted/60 focus-visible:ring-ring flex min-w-0 flex-1 items-center gap-3 py-1.5 pl-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset"
        aria-label={`Pinned message ${position} of ${total}. Show in conversation`}
      >
        <span className="bg-primary h-8 w-0.5 shrink-0 rounded-full" aria-hidden="true" />
        <Pin className="text-primary size-4 shrink-0" aria-hidden="true" />
        <span className="min-w-0">
          <span className="text-primary block text-xs font-semibold">
            Pinned message{total > 1 ? ` ${position}/${total}` : ''}
          </span>
          <span className="block truncate text-sm">
            <span className="font-medium">{senderLabel(message)}:</span>{' '}
            {messagePreviewText(message)}
          </span>
        </span>
      </button>
      <button
        type="button"
        onClick={onOpenList}
        aria-label="All pinned messages"
        title="All pinned messages"
        className="text-muted-foreground hover:bg-muted focus-visible:ring-ring inline-flex size-8 items-center justify-center rounded-md focus-visible:outline-none focus-visible:ring-2"
      >
        <ListOrdered className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}
