import { cn } from '@/lib/utils';

type ChatMessageReactionsProps = {
  isOwnMessage: boolean;
  reactions: Array<{ emoji: string; count: number }>;
  ownEmoji: string | null;
  onToggle: (emoji: string) => void;
};

/** Reaction chips under a bubble; pressing your own reaction removes it. */
export function ChatMessageReactions({
  isOwnMessage,
  reactions,
  ownEmoji,
  onToggle,
}: ChatMessageReactionsProps) {
  if (!reactions.length) return null;
  return (
    <div
      className={cn('-mt-1.5 flex flex-wrap gap-1 px-2', isOwnMessage && 'justify-end')}
      role="group"
      aria-label="Reactions"
    >
      {reactions.map((reaction) => {
        const mine = reaction.emoji === ownEmoji;
        return (
          <button
            key={reaction.emoji}
            type="button"
            aria-pressed={mine}
            aria-label={`${reaction.emoji} ${reaction.count}${mine ? ', your reaction' : ''}`}
            onClick={() => onToggle(reaction.emoji)}
            className={cn(
              'bg-popover border-surface-border shadow-bubble inline-flex h-6 items-center gap-1 rounded-full border px-1.5 text-sm',
              'focus-visible:ring-ring hover:bg-muted focus-visible:outline-none focus-visible:ring-2',
              mine && 'border-primary/50 bg-message-highlight',
            )}
          >
            <span aria-hidden="true">{reaction.emoji}</span>
            {reaction.count > 1 ? (
              <span className="text-muted-foreground text-[11px]">{reaction.count}</span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
