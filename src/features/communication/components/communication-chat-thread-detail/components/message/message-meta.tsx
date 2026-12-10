import { Check, CheckCheck, Pin, Star } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ReadReceiptState } from '../../utils/transcript-rows';
import { formatMessageTime } from '../../utils/communication-chat-thread-detail-message';

type MessageMetaProps = {
  createdAt: string | null;
  isOwn: boolean;
  pinned: boolean;
  starred: boolean;
  receipt: ReadReceiptState | null;
  /** Inline meta floats beside the last text line; cards and media put it on its own line. */
  placement: 'inline' | 'below';
};

/** Time, pin/star markers and read ticks inside the bubble. */
export function MessageMeta({
  createdAt,
  isOwn,
  pinned,
  starred,
  receipt,
  placement,
}: MessageMetaProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 text-[11px] leading-4 whitespace-nowrap select-none',
        isOwn ? 'text-bubble-own-foreground/75' : 'text-bubble-meta',
        placement === 'inline' ? 'relative top-1.5 float-right ml-3' : 'mt-1 flex justify-end',
      )}
    >
      {pinned ? <Pin className="size-3" aria-label="Pinned" /> : null}
      {starred ? <Star className="size-3 fill-current" aria-label="Starred" /> : null}
      <time dateTime={createdAt ?? undefined}>{formatMessageTime(createdAt)}</time>
      {receipt === 'read' ? (
        <CheckCheck className="text-bubble-own-foreground size-3.5" aria-label="Read" />
      ) : null}
      {receipt === 'sent' ? <Check className="size-3.5" aria-label="Sent" /> : null}
    </span>
  );
}
