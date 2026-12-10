import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export interface SummaryItem {
  label: string;
  value: ReactNode;
  /** Optional status colour for the value. */
  tone?: 'success' | 'warning' | 'danger' | 'info' | 'neutral';
  hint?: ReactNode;
}

const TONE: Record<NonNullable<SummaryItem['tone']>, string> = {
  success: 'text-status-success',
  warning: 'text-status-warning',
  danger: 'text-status-danger',
  info: 'text-status-info',
  neutral: '',
};

/** Key figures under a detail or report header. */
export function SummaryStrip({ items }: { items: readonly SummaryItem[] }) {
  if (!items.length) return null;
  return (
    <dl className="border-surface-border bg-card grid grid-cols-2 gap-px overflow-hidden rounded-lg border sm:grid-cols-3 lg:grid-cols-[repeat(auto-fit,minmax(10rem,1fr))]">
      {items.map((item) => (
        <div key={item.label} className="bg-card space-y-0.5 px-card py-3">
          <dt className="text-muted-foreground text-xs">{item.label}</dt>
          <dd
            className={cn('text-base font-semibold tabular-nums', item.tone ? TONE[item.tone] : '')}
          >
            {item.value}
          </dd>
          {item.hint ? <dd className="text-muted-foreground text-xs">{item.hint}</dd> : null}
        </div>
      ))}
    </dl>
  );
}
