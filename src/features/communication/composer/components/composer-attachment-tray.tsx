import type { ComposerAttachment } from '../types/composer.types';
import { ComposerAttachmentTile } from './composer-attachment-tile';

type Props = {
  items: readonly ComposerAttachment[];
  disabled: boolean;
  onRemove: (id: string) => void;
  onRetry: (id: string) => void;
};

/** Files waiting to be sent with the next message, in the order they will be sent. */
export function ComposerAttachmentTray({ items, disabled, onRemove, onRetry }: Props) {
  if (!items.length) return null;
  return (
    <ul
      className="flex gap-2 overflow-x-auto pb-1"
      aria-label={`${items.length} ${items.length === 1 ? 'attachment' : 'attachments'}`}
    >
      {items.map((item) => (
        <ComposerAttachmentTile
          key={item.id}
          item={item}
          disabled={disabled}
          onRemove={onRemove}
          onRetry={onRetry}
        />
      ))}
    </ul>
  );
}
