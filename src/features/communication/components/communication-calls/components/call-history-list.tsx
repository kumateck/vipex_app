import { memo } from 'react';
import type { CallHistoryFilter } from '../communication-calls-utils';
import { CALL_HISTORY_FILTERS } from '../communication-calls-utils';
import type { CallHistoryRow as Row } from '../hooks/use-call-history';
import { CallHistoryRow } from './call-history-row';

/** Loading, empty and filled states of the call log, with the "x of y calls" count. */
export const CallHistoryList = memo(function CallHistoryList({
  rows,
  total,
  isLoading,
  isSuccess,
  search,
  filter,
  startingId,
  locked,
  onRedial,
}: {
  rows: readonly Row[];
  total: number;
  isLoading: boolean;
  isSuccess: boolean;
  search: string;
  filter: CallHistoryFilter;
  startingId: string | null;
  /** True while a call is starting or one is already open. */
  locked: boolean;
  onRedial: (row: Row) => void;
}) {
  const filterLabel = CALL_HISTORY_FILTERS.find((item) => item.value === filter)?.label;
  const emptyMessage = search
    ? 'No matching calls.'
    : filter === 'all'
      ? 'No calls yet.'
      : `No ${filterLabel?.toLowerCase()} calls.`;
  return (
    <div className="max-w-3xl space-y-3">
      {isLoading ? (
        <p role="status" className="text-muted-foreground">
          Loading calls…
        </p>
      ) : null}
      {isSuccess && !rows.length ? (
        <p className="text-muted-foreground rounded-lg border p-4 text-sm">{emptyMessage}</p>
      ) : null}
      {rows.length ? (
        <ul className="bg-card border-surface-border divide-y rounded-xl border">
          {rows.map((row) => (
            <CallHistoryRow
              key={row.call.id}
              row={row}
              busy={startingId === row.call.id}
              disabled={locked}
              onRedial={onRedial}
            />
          ))}
        </ul>
      ) : null}
      <p className="text-muted-foreground text-center text-xs" aria-live="polite">
        {rows.length} of {total} calls
      </p>
    </div>
  );
});
