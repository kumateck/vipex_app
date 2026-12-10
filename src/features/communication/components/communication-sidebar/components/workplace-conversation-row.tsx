import type { ReactNode } from 'react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';

type WorkplaceConversationRowProps = {
  name: string;
  initials: ReactNode;
  line: ReactNode;
  lineTone?: 'muted' | 'typing' | 'draft';
  time: string | null;
  unreadCount: number;
  mentionCount?: number;
  isOnline?: boolean | null;
  selected: boolean;
  disabled?: boolean;
  trailing?: ReactNode;
  onSelect: () => void;
};

const LINE_TONE = {
  muted: 'text-muted-foreground',
  typing: 'text-status-success',
  draft: 'text-status-warning',
};

/** Directory row: avatar with presence, name, role or activity, time and unread badge. */
export function WorkplaceConversationRow({
  name,
  initials,
  line,
  lineTone = 'muted',
  time,
  unreadCount,
  mentionCount = 0,
  isOnline,
  selected,
  disabled,
  trailing,
  onSelect,
}: WorkplaceConversationRowProps) {
  const unread = unreadCount > 0;
  return (
    <button
      type="button"
      onClick={onSelect}
      disabled={disabled}
      aria-current={selected ? 'page' : undefined}
      aria-label={`${name}${unread ? `, ${unreadCount} unread` : ''}${mentionCount ? `, ${mentionCount} mentions` : ''}`}
      className={cn(
        'focus-visible:ring-ring flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left focus-visible:outline-none focus-visible:ring-2 disabled:opacity-60',
        selected ? 'bg-primary/12' : 'hover:bg-muted',
      )}
    >
      <span className="relative shrink-0">
        <Avatar className="size-10">
          <AvatarFallback className="bg-primary/12 text-primary text-xs font-semibold">
            {initials}
          </AvatarFallback>
        </Avatar>
        {isOnline !== undefined && isOnline !== null ? (
          <span
            aria-hidden="true"
            className={cn(
              'border-sidebar absolute right-0 bottom-0 size-3 rounded-full border-2',
              isOnline ? 'bg-status-success-solid' : 'bg-muted-foreground/40',
            )}
          />
        ) : null}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-2">
          <span className={cn('truncate text-sm font-medium', selected && 'text-primary')}>
            {name}
          </span>
          {time ? (
            <span
              className={cn(
                'shrink-0 text-[11px]',
                unread ? 'text-primary font-semibold' : 'text-muted-foreground',
              )}
            >
              {time}
            </span>
          ) : null}
        </span>
        <span className="mt-0.5 flex items-center justify-between gap-2">
          <span className={cn('truncate text-xs', LINE_TONE[lineTone])}>{line}</span>
          <span className="flex shrink-0 items-center gap-1">
            {trailing}
            {mentionCount > 0 ? (
              <span className="bg-unread-badge text-unread-badge-foreground inline-flex size-5 items-center justify-center rounded-full text-[11px] font-bold">
                @
              </span>
            ) : null}
            {unread ? (
              <span className="bg-unread-badge text-unread-badge-foreground inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-semibold">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            ) : null}
          </span>
        </span>
      </span>
    </button>
  );
}
