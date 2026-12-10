import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type StatusTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'accent';

const TONE: Record<StatusTone, string> = {
  success: 'border-status-success/30 bg-status-success-surface text-status-success',
  warning: 'border-status-warning/30 bg-status-warning-surface text-status-warning',
  danger: 'border-status-danger/30 bg-status-danger-surface text-status-danger',
  info: 'border-status-info/30 bg-status-info-surface text-status-info',
  neutral: 'border-status-neutral/30 bg-status-neutral-surface text-status-neutral',
  accent: 'border-status-accent/30 bg-status-accent-surface text-status-accent',
};

/** A record's state (Open, Completed, ...) in the status colours. */
export function StatusBadge({ tone, children }: { tone: StatusTone; children: ReactNode }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap',
        TONE[tone],
      )}
    >
      {children}
    </span>
  );
}
