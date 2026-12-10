import { memo, type ReactNode } from 'react';

/** Visible heading for a table's toolbar slot, for pages that show more than one table. */
export const FleetTableHeading = memo(function FleetTableHeading({
  title,
  hint,
}: {
  title: string;
  hint?: ReactNode;
}) {
  return (
    <div className="min-w-0">
      <h2 className="text-sm font-semibold">{title}</h2>
      {hint ? <p className="text-muted-foreground text-xs">{hint}</p> : null}
    </div>
  );
});
