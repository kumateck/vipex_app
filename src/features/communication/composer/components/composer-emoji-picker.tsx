import { memo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { EMOJI_CATEGORIES } from '../utils/emoji-data';

type Props = { onPick: (emoji: string) => void };

/** Emoji panel above the composer; picking inserts plain Unicode text at the caret. */
export const ComposerEmojiPicker = memo(function ComposerEmojiPicker({ onPick }: Props) {
  const [active, setActive] = useState(EMOJI_CATEGORIES[0]?.id ?? '');
  const category = EMOJI_CATEGORIES.find((entry) => entry.id === active) ?? EMOJI_CATEGORIES[0];
  return (
    <section
      className="bg-popover text-popover-foreground absolute bottom-full left-0 z-30 mb-2 w-80 max-w-[calc(100vw-2rem)] rounded-xl border p-2 shadow-lg"
      aria-label="Emoji"
    >
      <div className="flex gap-1 border-b pb-1.5">
        {EMOJI_CATEGORIES.map((entry) => (
          <Button
            key={entry.id}
            type="button"
            variant="ghost"
            size="icon-sm"
            className={cn('rounded-lg text-base', entry.id === active && 'bg-accent')}
            aria-label={entry.label}
            aria-pressed={entry.id === active}
            title={entry.label}
            onClick={() => setActive(entry.id)}
          >
            {entry.emojis[0]}
          </Button>
        ))}
      </div>
      <h3 className="text-muted-foreground px-1 pt-2 pb-1 text-xs font-medium">
        {category?.label}
      </h3>
      <div className="grid max-h-48 grid-cols-8 gap-0.5 overflow-y-auto">
        {category?.emojis.map((emoji) => (
          <Button
            key={emoji}
            type="button"
            variant="ghost"
            size="icon-sm"
            className="rounded-lg text-lg"
            aria-label={`Insert ${emoji}`}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onPick(emoji)}
          >
            {emoji}
          </Button>
        ))}
      </div>
    </section>
  );
});
