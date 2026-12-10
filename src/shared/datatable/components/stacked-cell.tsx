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
 * One table cell holding a few labelled fields, as in ORYX ("Composition: 5 ml" over
 * "Master batch: 3,000 L"): a small muted label and the value in the body size. Use it when the
 * lines need labels to be understood, and keep it to two or three lines; prefer `TwoLineCell`
 * when a main value and a muted line are enough. Empty values show "-".
 * Rendered as a description list so screen readers announce each label with its value.
 */
export const StackedCell = memo(function StackedCell({
  lines,
  footer,
  className,
}: StackedCellProps) {
  const visible = lines.filter((line): line is StackedCellLine => Boolean(line));
  return (
    <div className={cn('min-w-36 space-y-1 whitespace-normal', className)} data-slot="stacked-cell">
      <dl className="space-y-0.5 text-sm leading-snug">
        {visible.map((line, index) => (
          <div
            key={`${line.label}-${index}`}
            className="flex min-w-0 flex-wrap items-baseline gap-x-1 [overflow-wrap:anywhere]"
          >
            <dt className="text-muted-foreground text-xs">{line.label}:</dt>
            <dd className={cn('min-w-0', line.strong && 'text-foreground font-medium')}>
              <span>{isEmpty(line.value) ? '-' : line.value}</span>
            </dd>
            {line.adornment ? <dd className="contents">{line.adornment}</dd> : null}
          </div>
        ))}
      </dl>
      {footer}
    </div>
  );
});
