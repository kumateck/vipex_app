import type React from 'react';
import { useRef, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { useScrollTopOnNavigate } from '../hooks/use-scroll-top-on-navigate';
import { PrintLetterhead } from './print-letterhead';

/**
 * The one scroll area for page content in both navigation layouts (ORYX `content-scroller`).
 * `html` and `body` never scroll (`apps/web/src/index.css`), so pages must not add their own
 * full-page scroller: a long page or table scrolls here, and wide tables scroll sideways inside
 * their own card. Focusable so keyboard users can scroll it after clicking into the page.
 */
export function ContentScroller({
  children,
  className,
  as: Element = 'main',
}: {
  children: ReactNode;
  className?: string;
  /** `div` when a parent is already the page's `<main>` landmark (the classic `SidebarInset`). */
  as?: 'main' | 'div';
}) {
  const ref = useRef<HTMLElement>(null);
  useScrollTopOnNavigate(ref);
  return (
    <Element
      ref={ref as React.RefObject<HTMLDivElement>}
      id="main-content"
      tabIndex={-1}
      className={cn(
        'flex min-h-0 min-w-0 flex-1 flex-col gap-4 overflow-x-auto overflow-y-auto overscroll-contain outline-none [container-type:size]',
        className,
      )}
    >
      <PrintLetterhead />
      {children}
    </Element>
  );
}
