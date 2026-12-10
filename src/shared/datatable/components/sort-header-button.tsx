import type { MouseEvent, ReactNode } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { cn } from '@/lib/utils';

export function SortHeaderButton({
  direction,
  onToggle,
  children,
}: {
  direction: false | 'asc' | 'desc';
  onToggle: ((event: MouseEvent<HTMLButtonElement>) => void) | undefined;
  children: ReactNode;
}) {
  const Icon = direction === 'asc' ? ArrowUp : direction === 'desc' ? ArrowDown : ArrowUpDown;
  return (
    <button
      type="button"
      onClick={onToggle}
      className="hover:bg-hover focus-visible:outline-ring -mx-1 inline-flex max-w-full items-center gap-1.5 rounded px-1 py-0.5 text-left font-semibold focus-visible:outline-2"
    >
      <span className="whitespace-nowrap">{children}</span>
      <Icon aria-hidden="true" className={cn('size-3.5 shrink-0', !direction && 'opacity-50')} />
    </button>
  );
}
