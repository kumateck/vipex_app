import { cn } from '@/lib/utils';
import type { MentionSuggestion } from '../../components/communication-chat-thread-detail/types/communication-chat-thread-detail.types';

type Props = {
  id: string;
  suggestions: readonly MentionSuggestion[];
  activeIndex: number;
  onPick: (suggestion: MentionSuggestion) => void;
};

export function mentionOptionId(listId: string, suggestion: MentionSuggestion) {
  return `${listId}-${suggestion.key}`;
}

function initials(label: string) {
  const parts = label.replace(/^@/, '').trim().split(/\s+/);
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase() || '@';
}

/** People to mention; the textarea keeps focus and drives the arrows, Enter and Escape. */
export function ComposerMentionMenu({ id, suggestions, activeIndex, onPick }: Props) {
  if (!suggestions.length) return null;
  return (
    <div
      id={id}
      role="listbox"
      aria-label="Mention someone"
      className="bg-popover text-popover-foreground absolute bottom-full left-0 z-30 mb-2 max-h-64 w-72 max-w-full overflow-y-auto rounded-xl border p-1 shadow-lg"
    >
      {suggestions.map((suggestion, index) => (
        <div
          key={suggestion.key}
          id={mentionOptionId(id, suggestion)}
          role="option"
          aria-selected={index === activeIndex}
          className={cn(
            'flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm',
            index === activeIndex ? 'bg-accent text-accent-foreground' : 'hover:bg-muted',
          )}
          onMouseDown={(event) => {
            event.preventDefault();
            onPick(suggestion);
          }}
        >
          <span
            className="bg-primary/12 text-primary grid size-7 shrink-0 place-items-center rounded-full text-xs font-semibold"
            aria-hidden
          >
            {initials(suggestion.label)}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate font-medium">{suggestion.label}</span>
            <span className="text-muted-foreground block truncate text-xs">
              {suggestion.subLabel}
            </span>
          </span>
        </div>
      ))}
    </div>
  );
}
