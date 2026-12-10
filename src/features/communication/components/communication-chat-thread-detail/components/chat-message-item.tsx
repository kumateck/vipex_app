import { memo } from 'react';
import { Check } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import { useChatMessageContext } from '../hooks/use-chat-message-context';
import {
  extractReactions,
  hasUserFlag,
  isMessageFlagged,
} from '../utils/communication-chat-thread-detail-message';
import { canEditOrDelete, ownReactionOf } from '../utils/message-capabilities';
import { senderToneFor, type TranscriptRow } from '../utils/transcript-rows';
import { ChatMessageReactions } from './chat-message-reactions';
import { bodyLayoutFor, MessageBody } from './message/message-body';
import { MessageBubble } from './message/message-bubble';
import { MessageHoverActions } from './message/message-hover-actions';
import { MessageMeta } from './message/message-meta';

function initialsOf(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return (
    (parts[0]?.[0] ?? '?') + (parts.length > 1 ? (parts.at(-1)?.[0] ?? '') : '')
  ).toUpperCase();
}

/** One transcript row: day chip, optional selection box, group avatar, bubble and actions. */
export const ChatMessageItem = memo(function ChatMessageItem({ row }: { row: TranscriptRow }) {
  const context = useChatMessageContext();
  const { message, cluster, isOwn, dayLabel } = row;
  const isDeleted = Boolean(message.deletedAt);
  const tail = cluster === 'single' || cluster === 'first';
  const senderName = context.senderLabel(message);
  const showGroupSender = context.isGroupLike && !isOwn;
  const pinned = isMessageFlagged(
    message,
    context.currentUserId,
    'pinnedByUserIds',
    context.sharedPins,
  );
  const starred = hasUserFlag(message, context.currentUserId, 'starredByUserIds');
  const selected = context.selectedIds.has(message.id);
  const ownEmoji = ownReactionOf(message, context.currentUserId);
  const reactions = isDeleted ? [] : extractReactions(message);
  const { metaBelow } = bodyLayoutFor(message);
  const canEditDelete = canEditOrDelete(message, context.currentUserId);

  return (
    <div
      ref={(element) => context.registerMessageElement(message.id, element)}
      className={cn(tail ? 'mt-2.5' : 'mt-0.5')}
    >
      {dayLabel ? (
        <div className="my-3 flex justify-center" role="separator" aria-label={dayLabel}>
          <span className="bg-chat-day text-chat-day-foreground shadow-bubble rounded-md px-3 py-1 text-xs">
            {dayLabel}
          </span>
        </div>
      ) : null}
      <div
        className={cn(
          'group/row flex items-start gap-2 rounded-md px-[clamp(0.75rem,5%,4rem)] py-px',
          isOwn ? 'flex-row-reverse' : 'flex-row',
          (selected || context.highlightedMessageId === message.id) && 'bg-message-highlight',
          context.selectionActive && 'cursor-pointer',
        )}
        onClick={context.selectionActive ? () => context.onToggleSelected(message) : undefined}
      >
        {context.selectionActive ? (
          <button
            type="button"
            role="checkbox"
            aria-checked={selected}
            aria-label={`Select message from ${senderName}`}
            onClick={(event) => {
              event.stopPropagation();
              context.onToggleSelected(message);
            }}
            className={cn(
              'focus-visible:ring-ring mt-2 inline-flex size-5 shrink-0 items-center justify-center rounded border focus-visible:outline-none focus-visible:ring-2',
              selected
                ? 'bg-primary border-primary text-primary-foreground'
                : 'border-input bg-background',
              isOwn ? 'order-first ml-auto' : '',
            )}
          >
            {selected ? <Check className="size-3.5" aria-hidden="true" /> : null}
          </button>
        ) : null}
        {showGroupSender ? (
          tail ? (
            <Avatar className="size-8 shrink-0">
              <AvatarFallback className="text-[11px] font-semibold">
                {initialsOf(senderName)}
              </AvatarFallback>
            </Avatar>
          ) : (
            <span className="w-8 shrink-0" aria-hidden="true" />
          )
        ) : null}
        <div
          className={cn(
            'flex max-w-[min(65%,560px)] min-w-0 flex-col',
            isOwn ? 'items-end' : 'items-start',
          )}
        >
          <MessageBubble
            isOwn={isOwn}
            cluster={cluster}
            highlighted={context.highlightedMessageId === message.id}
            sender={
              showGroupSender
                ? { name: senderName, tone: senderToneFor(message.senderUserId ?? senderName) }
                : null
            }
          >
            <MessageBody message={message} isOwn={isOwn} />
            <MessageMeta
              createdAt={message.createdAt}
              isOwn={isOwn}
              pinned={pinned}
              starred={starred}
              receipt={isOwn && !isDeleted ? context.readReceipt(message) : null}
              placement={metaBelow ? 'below' : 'inline'}
            />
          </MessageBubble>
          <ChatMessageReactions
            isOwnMessage={isOwn}
            reactions={reactions}
            ownEmoji={ownEmoji}
            onToggle={(emoji) => context.onReact(message, emoji)}
          />
        </div>
        {!context.selectionActive && !isDeleted ? (
          <MessageHoverActions
            message={message}
            isOwn={isOwn}
            pinned={pinned}
            starred={starred}
            canEditDelete={canEditDelete}
          />
        ) : null}
      </div>
    </div>
  );
});
