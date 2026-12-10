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
 * Outer frame of every page: density-aware padding and vertical rhythm. The layout's
 * `ContentScroller` scrolls the page. Unlike ScrollableWrapper, it never grows wider than
 * the screen, so wide tables scroll inside their own card.
 *
 * With `fill`, a shared data table placed directly inside takes the height left under the header,
 * so its header row and paging footer stay in view while rows scroll (from 768 px wide; see
 * `apps/web/src/index.css` and docs/PAGE_LAYOUTS.md#full-height-lists).
 */
export function PageShell({
  children,
  width = 'full',
  fill = false,
  className,
}: {
  children: ReactNode;
  width?: PageWidth;
  fill?: boolean;
  className?: string;
}) {
  return (
    <div
      data-page-fill={fill || undefined}
      className={cn('mx-auto w-full min-w-0 space-y-layout p-page', WIDTHS[width], className)}
    >
      {children}
    </div>
  );
}
