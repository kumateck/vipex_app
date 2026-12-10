import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

const WIDTHS = {
  /** Lists, reports and dashboards: use the full content width. */
  full: '',
  /** Detail pages. */
  wide: 'max-w-6xl',
  /** Forms and settings: a readable column. */
  form: 'max-w-4xl',
} as const;

export type PageWidth = keyof typeof WIDTHS;

/**
 * Outer frame of every page: density-aware padding and vertical rhythm. The layout (classic window
 * or workspace content area) scrolls the page. Unlike ScrollableWrapper, it never grows wider than
 * the screen, so wide tables scroll inside their own card.
 */
export function PageShell({
  children,
  width = 'full',
  className,
}: {
  children: ReactNode;
  width?: PageWidth;
  className?: string;
}) {
  return (
    <div className={cn('mx-auto w-full min-w-0 space-y-layout p-page', WIDTHS[width], className)}>
      {children}
    </div>
  );
}
