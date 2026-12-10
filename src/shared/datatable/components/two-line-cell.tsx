import { memo, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

export interface TwoLineCellProps {
  /** Main value, shown in the body size and weight (a name, a code, a place). */
  primary: ReactNode;
  /** Muted lines under it, in reading order. Empty entries are skipped. */
  secondary?: ReactNode | ReadonlyArray<ReactNode>;
  /** Inline content after the main value, such as a badge. */
  adornment?: ReactNode;
  /** Read before the main value by screen readers only, for example "Receiver". */
  srLabel?: string;
  className?: string;
}

function isEmpty(value: ReactNode) {
  return value === null || value === undefined || value === false || value === '';
}

/**
 * The default table cell for a record field and its context, as in ORYX: the main value on top,
 * one or two muted lines under it, no visible labels ("X'zole Suspension" over "NL006 · Syrup").
 * Use `StackedCell` only when the lines need labels to be understood.
 */
export const TwoLineCell = memo(function TwoLineCell({
  primary,
  secondary,
  adornment,
  srLabel,
  className,
}: TwoLineCellProps) {
  const lines = (Array.isArray(secondary) ? secondary : [secondary]).filter(
    (line) => !isEmpty(line as ReactNode),
  ) as ReactNode[];
  return (
    <div className={cn('min-w-32 space-y-0.5', className)} data-slot="two-line-cell">
      <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-sm font-medium [overflow-wrap:anywhere]">
        <span>
          {srLabel ? <span className="sr-only">{srLabel}: </span> : null}
          {isEmpty(primary) ? '-' : primary}
        </span>
        {adornment}
      </div>
      {lines.map((line, index) => (
        <div key={index} className="text-muted-foreground text-xs [overflow-wrap:anywhere]">
          {line}
        </div>
      ))}
    </div>
  );
});
