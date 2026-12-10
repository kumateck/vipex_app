import { Reply, SmilePlus } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import type { CommunicationMessage } from '../../../../api/communication.api';
import { useChatMessageContext } from '../../hooks/use-chat-message-context';
import { QUICK_REACTION_EMOJIS } from '../../types/communication-chat-thread-detail.types';
import { MessageActionsMenu } from './message-actions-menu';

const ACTION_BUTTON =
  'text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-ring inline-flex size-7 items-center justify-center rounded-md focus-visible:outline-none focus-visible:ring-2';

type MessageHoverActionsProps = {
  message: CommunicationMessage;
  isOwn: boolean;
  pinned: boolean;
  starred: boolean;
  canEditDelete: boolean;
};

/** React, reply and more: shown beside the bubble on hover or keyboard focus. */
export function MessageHoverActions(props: MessageHoverActionsProps) {
  const { message } = props;
  const context = useChatMessageContext();
  return (
    <div
      role="toolbar"
      aria-label="Message actions"
      className={cn(
        'bg-popover border-surface-border flex shrink-0 items-center gap-0.5 self-center rounded-lg border p-0.5 shadow-sm',
        'opacity-0 transition-opacity group-hover/row:opacity-100 group-focus-within/row:opacity-100',
        'has-[[data-state=open]]:opacity-100',
      )}
    >
      <Popover>
        <PopoverTrigger asChild>
          <button type="button" aria-label="React to message" className={ACTION_BUTTON}>
            <SmilePlus className="size-4" aria-hidden="true" />
          </button>
        </PopoverTrigger>
        <PopoverContent side="top" className="w-auto rounded-full p-1">
          <div className="flex items-center gap-0.5" role="group" aria-label="Reactions">
            {QUICK_REACTION_EMOJIS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                aria-label={`React with ${emoji}`}
                onClick={() => context.onReact(message, emoji)}
                className="hover:bg-muted focus-visible:ring-ring inline-flex size-8 items-center justify-center rounded-full text-lg focus-visible:outline-none focus-visible:ring-2"
              >
                {emoji}
              </button>
            ))}
          </div>
        </PopoverContent>
      </Popover>
      <button
        type="button"
        aria-label="Reply"
        className={ACTION_BUTTON}
        onClick={() => context.onReply(message)}
      >
        <Reply className="size-4" aria-hidden="true" />
      </button>
      <MessageActionsMenu {...props} triggerClassName={ACTION_BUTTON} />
    </div>
  );
}
