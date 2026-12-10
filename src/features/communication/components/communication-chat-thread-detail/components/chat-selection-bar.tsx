import { Copy, Forward, Star, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

type ChatSelectionBarProps = {
  count: number;
  canForward: boolean;
  canCopy: boolean;
  onCancel: () => void;
  onCopy: () => void;
  onForward: () => void;
  onStar: () => void;
};

/** Replaces the composer while selecting messages. */
export function ChatSelectionBar({
  count,
  canForward,
  canCopy,
  onCancel,
  onCopy,
  onForward,
  onStar,
}: ChatSelectionBarProps) {
  const none = count === 0;
  return (
    <div
      role="toolbar"
      aria-label="Selected messages"
      className="bg-chat-panel border-chat-divider flex shrink-0 items-center gap-2 border-t px-3 py-2.5 sm:px-5"
    >
      <Button variant="ghost" size="icon" onClick={onCancel} aria-label="Cancel selection">
        <X className="size-4" aria-hidden="true" />
      </Button>
      <p className="flex-1 text-sm font-medium" aria-live="polite">
        {count} selected
      </p>
      <Button variant="ghost" size="sm" disabled={none} onClick={onStar}>
        <Star className="size-4" aria-hidden="true" /> Star
      </Button>
      <Button variant="ghost" size="sm" disabled={none || !canCopy} onClick={onCopy}>
        <Copy className="size-4" aria-hidden="true" /> Copy
      </Button>
      <Button size="sm" disabled={none || !canForward} onClick={onForward}>
        <Forward className="size-4" aria-hidden="true" /> Forward
      </Button>
    </div>
  );
}
