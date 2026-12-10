import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import type { ClusterPosition, SenderTone } from '../../utils/transcript-rows';
import { SENDER_TONE_CLASS } from '../../utils/transcript-rows';

type MessageBubbleProps = {
  isOwn: boolean;
  cluster: ClusterPosition;
  sender: { name: string; tone: SenderTone } | null;
  highlighted: boolean;
  children: ReactNode;
};

const TAIL_BASE =
  "before:absolute before:top-0 before:h-[13px] before:w-2 before:bg-inherit before:content-['']";

/** Dodo-style bubble: own on the primary role, incoming on the card role; tail on the first. */
export function MessageBubble({
  isOwn,
  cluster,
  sender,
  highlighted,
  children,
}: MessageBubbleProps) {
  const tail = cluster === 'single' || cluster === 'first';
  return (
    <div
      className={cn(
        'shadow-bubble relative max-w-full min-w-[72px] rounded-lg px-2.5 pt-1.5 pb-1.5 text-sm leading-[19px] [overflow-wrap:anywhere]',
        isOwn
          ? 'bg-bubble-own text-bubble-own-foreground'
          : 'bg-bubble-incoming text-bubble-incoming-foreground',
        tail && TAIL_BASE,
        tail &&
          (isOwn
            ? 'rounded-tr-none before:-right-2 before:[clip-path:polygon(0_0,100%_0,0_100%)]'
            : 'rounded-tl-none before:-left-2 before:[clip-path:polygon(0_0,100%_0,100%_100%)]'),
        highlighted && 'ring-bubble-accent ring-2',
      )}
    >
      {sender && tail ? (
        <span
          className={cn('mb-0.5 block text-[12.5px] font-semibold', SENDER_TONE_CLASS[sender.tone])}
        >
          {sender.name}
        </span>
      ) : null}
      {children}
    </div>
  );
}
