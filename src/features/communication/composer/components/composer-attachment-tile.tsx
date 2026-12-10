import { memo } from 'react';
import { FileText, Film, Music, RotateCcw, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useObjectUrl } from '../hooks/use-object-url';
import type { ComposerAttachment } from '../types/composer.types';
import { formatFileSize, isPreviewableImage } from '../utils/attachment-files';

type Props = {
  item: ComposerAttachment;
  disabled: boolean;
  onRemove: (id: string) => void;
  onRetry: (id: string) => void;
};

function statusText(item: ComposerAttachment) {
  if (item.upload === 'failed') return item.error || 'Upload failed.';
  if (item.sendSeq !== null) return item.upload === 'uploaded' ? 'Sending…' : 'Sends after upload';
  if (item.upload === 'uploaded') return 'Ready';
  if (item.upload === 'uploading') {
    // Every byte is sent; the server is still storing the file.
    return item.progress >= 100 ? 'Finishing…' : `Uploading ${item.progress}%`;
  }
  return 'Preparing…';
}

const KIND_ICON = { image: FileText, video: Film, audio: Music, file: FileText } as const;

/** One file in the tray: image thumbnail or file chip, with progress, retry and remove. */
export const ComposerAttachmentTile = memo(function ComposerAttachmentTile({
  item,
  disabled,
  onRemove,
  onRetry,
}: Props) {
  const image = isPreviewableImage(item.file);
  const url = useObjectUrl(image ? item.file : null);
  const failed = item.upload === 'failed';
  const busy = item.upload !== 'uploaded' && !failed;
  const Icon = KIND_ICON[item.kind];
  const name = item.file.name;

  return (
    <li
      className={cn(
        'bg-card relative flex min-w-0 items-center gap-2.5 overflow-hidden rounded-xl border p-2 pr-1',
        image ? 'w-44' : 'w-60',
        failed && 'border-destructive/50',
      )}
      data-state={failed ? 'failed' : item.upload}
    >
      {image && url ? (
        <img src={url} alt="" className="bg-muted size-12 shrink-0 rounded-lg object-cover" />
      ) : (
        <span className="bg-muted text-muted-foreground grid size-12 shrink-0 place-items-center rounded-lg">
          <Icon className="size-5" aria-hidden />
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium" title={name}>
          {name}
        </span>
        <span
          className={cn(
            'block truncate text-xs',
            failed ? 'text-destructive' : 'text-muted-foreground',
          )}
          role={failed ? 'alert' : undefined}
        >
          {formatFileSize(item.file.size)} · {statusText(item)}
        </span>
      </span>
      <span className="flex shrink-0 flex-col items-center">
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          className="rounded-full"
          aria-label={`Remove attachment ${name}`}
          disabled={disabled}
          onClick={() => onRemove(item.id)}
        >
          <X aria-hidden />
        </Button>
        {failed ? (
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            className="rounded-full"
            aria-label={`Retry upload of ${name}`}
            disabled={disabled}
            onClick={() => onRetry(item.id)}
          >
            <RotateCcw aria-hidden />
          </Button>
        ) : null}
      </span>
      {busy ? (
        <span
          className="bg-muted absolute inset-x-0 bottom-0 h-1"
          role="progressbar"
          aria-label={`Upload of ${name}`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={item.progress}
        >
          <span
            className="bg-primary block h-full transition-[width] duration-300 motion-reduce:transition-none"
            style={{ width: `${Math.max(item.progress, 4)}%` }}
          />
        </span>
      ) : null}
    </li>
  );
});
