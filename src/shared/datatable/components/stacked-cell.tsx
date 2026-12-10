import { memo, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

export interface StackedCellLine {
  /** Short label shown before the value, for example "Receiver" or "Telephone". */
  label: string;
  value: ReactNode;
  /** Bold value: use for the first line of a group (a name or a place). */
  strong?: boolean;
  /** Extra inline content after the value, such as a badge. */
  adornment?: ReactNode;
}

export interface StackedCellProps {
  /** Lines in reading order. `null` entries are skipped, so optional lines can be inlined. */
  lines: ReadonlyArray<StackedCellLine | null | false | undefined>;
  /** Content below the lines, such as a status badge. */
  footer?: ReactNode;
  className?: string;
}

function isEmpty(value: ReactNode) {
  return value === null || value === undefined || value === false || value === '';
}

/**
 * One table cell holding a group of related fields as labelled lines, for example
 * Customer (receiver, telephone, sender, telephone) or Route (source, location, destination,
 * location). Use it instead of one column per field. Empty values show "-".
 * Rendered as a description list so screen readers announce each label with its value.
 */
export const StackedCell = memo(function StackedCell({
  lines,
  footer,
  className,
}: StackedCellProps) {
  const visible = lines.filter((line): line is StackedCellLine => Boolean(line));
  return (
    <div
      className={cn('max-w-72 min-w-40 space-y-1 whitespace-normal', className)}
      data-slot="stacked-cell"
    >
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-2 gap-y-0.5 text-xs leading-snug">
        {visible.map((line, index) => (
          <div key={`${line.label}-${index}`} className="contents">
            <dt className="text-muted-foreground">{line.label}:</dt>
            <dd
              className={cn(
                'flex min-w-0 flex-wrap items-center gap-1.5 [overflow-wrap:anywhere]',
                line.strong && 'text-foreground font-medium',
              )}
            >
              <span>{isEmpty(line.value) ? '-' : line.value}</span>
              {line.adornment}
            </dd>
          </div>
        ))}
      </dl>
      {footer}
    </div>
  );
});
