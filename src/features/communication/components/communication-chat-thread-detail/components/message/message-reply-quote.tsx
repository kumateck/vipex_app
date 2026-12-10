import { cn } from '@/lib/utils';
import { useChatMessageContext } from '../../hooks/use-chat-message-context';

type ReplyPreview = {
  sender?: string;
  senderUserId?: string | null;
  body: string;
  replyId?: string | null;
};

/** Quoted message inside a reply; jumps to the original when it is loaded. */
export function MessageReplyQuote({ reply, isOwn }: { reply: ReplyPreview; isOwn: boolean }) {
  const { resolveReplySenderLabel, onJumpToMessage } = useChatMessageContext();
  const targetId = reply.replyId?.trim() || null;
  const sender = resolveReplySenderLabel(reply);
  return (
    <button
      type="button"
      disabled={!targetId}
      onClick={() => targetId && onJumpToMessage(targetId)}
      aria-label={`Reply to ${sender}. ${targetId ? 'Show original message' : ''}`}
      className={cn(
        'mb-1 flex w-full min-w-0 overflow-hidden rounded-md text-left text-xs',
        'focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-2',
        isOwn ? 'bg-bubble-own-quote' : 'bg-bubble-quote',
        targetId ? 'cursor-pointer' : 'cursor-default',
      )}
    >
      <span
        aria-hidden="true"
        className={cn('w-1 shrink-0', isOwn ? 'bg-bubble-own-foreground' : 'bg-bubble-accent')}
      />
      <span className="min-w-0 px-2 py-1">
        <span
          className={cn(
            'block truncate font-semibold',
            isOwn ? 'text-bubble-own-foreground' : 'text-bubble-accent',
          )}
        >
          {sender}
        </span>
        <span className="line-clamp-2 opacity-80">{reply.body.trim() || 'Attachment'}</span>
      </span>
    </button>
  );
}
