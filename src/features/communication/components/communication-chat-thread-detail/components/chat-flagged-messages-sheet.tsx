import { Pin, PinOff, Star, StarOff } from 'lucide-react';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import type { CommunicationMessage } from '../../../api/communication.api';
import type { FlaggedPanel } from '../hooks/use-chat-flagged-messages';
import {
  formatDayLabel,
  formatMessageTime,
} from '../utils/communication-chat-thread-detail-message';
import { messagePreviewText } from '../utils/message-preview';

type ChatFlaggedMessagesSheetProps = {
  panel: FlaggedPanel | null;
  messages: CommunicationMessage[];
  isLoading: boolean;
  senderLabel: (message: CommunicationMessage) => string;
  onOpenChange: (open: boolean) => void;
  onShow: (message: CommunicationMessage) => void;
  onRemove: (message: CommunicationMessage) => void;
  /** Group chats: pins are shared with every member. */
  sharedPins?: boolean;
};

const COPY = {
  pinned: { title: 'Pinned messages', empty: 'You have not pinned any message here.' },
  starred: { title: 'Starred messages', empty: 'You have not starred any message here.' },
};

const SHARED_PINS = { title: 'Pinned messages', empty: 'No one has pinned a message here.' };

/** Pinned (shared in groups) or your starred messages in this conversation, newest first. */
export function ChatFlaggedMessagesSheet({
  panel,
  messages,
  isLoading,
  senderLabel,
  onOpenChange,
  onShow,
  onRemove,
  sharedPins = false,
}: ChatFlaggedMessagesSheetProps) {
  const sharedPinList = sharedPins && panel !== 'starred';
  const copy = sharedPinList ? SHARED_PINS : COPY[panel ?? 'pinned'];
  const RemoveIcon = panel === 'starred' ? StarOff : PinOff;
  const ItemIcon = panel === 'starred' ? Star : Pin;
  return (
    <Sheet open={panel !== null} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-sm">
        <SheetHeader>
          <SheetTitle>{copy.title}</SheetTitle>
          <SheetDescription>
            {sharedPinList
              ? 'Every member sees these pins, and anyone can unpin them.'
              : 'Only you see your pins and stars.'}
          </SheetDescription>
        </SheetHeader>
        <ul className="min-h-0 flex-1 space-y-1 overflow-y-auto px-4 pb-4">
          {isLoading ? <li className="text-muted-foreground text-sm">Loading…</li> : null}
          {!isLoading && !messages.length ? (
            <li className="text-muted-foreground text-sm">{copy.empty}</li>
          ) : null}
          {messages.map((message) => (
            <li key={message.id} className="hover:bg-muted flex items-start gap-1 rounded-md">
              <button
                type="button"
                onClick={() => onShow(message)}
                className="focus-visible:ring-ring flex min-w-0 flex-1 gap-2 rounded-md p-2 text-left focus-visible:outline-none focus-visible:ring-2"
              >
                <ItemIcon className="text-primary mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span className="min-w-0">
                  <span className="text-muted-foreground block text-xs">
                    {senderLabel(message)} · {formatDayLabel(message.createdAt)}{' '}
                    {formatMessageTime(message.createdAt)}
                  </span>
                  <span className="line-clamp-3 text-sm">{messagePreviewText(message)}</span>
                </span>
              </button>
              <button
                type="button"
                onClick={() => onRemove(message)}
                aria-label={panel === 'starred' ? 'Unstar message' : 'Unpin message'}
                className="text-muted-foreground hover:text-foreground focus-visible:ring-ring m-1 inline-flex size-8 shrink-0 items-center justify-center rounded-md focus-visible:outline-none focus-visible:ring-2"
              >
                <RemoveIcon className="size-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      </SheetContent>
    </Sheet>
  );
}
