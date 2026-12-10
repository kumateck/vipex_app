import { Button } from '@/components/ui/button';
import type { ParcelSearchRow } from '../../api/parcel.api';
import { callQueueStatusLabel } from './utils';

export function BulkCallSelectionSummary({
  rows,
  mixedRouting,
  onKeepStatus,
}: {
  rows: Pick<ParcelSearchRow, 'bookingCode' | 'status'>[];
  mixedRouting: boolean;
  onKeepStatus: (status: number) => void;
}) {
  const counts = new Map<number, number>();
  for (const { status } of rows) counts.set(status, (counts.get(status) ?? 0) + 1);

  return (
    <div className="space-y-2 text-sm">
      {mixedRouting ? (
        <div
          role="alert"
          className="space-y-1 rounded-md border border-destructive/40 bg-destructive/5 p-3"
        >
          <p className="font-medium">
            Save is disabled because the selected parcels are at stages with different available
            actions.
          </p>
          <p>
            Some parcels can still be routed to pickup or home delivery. Others are already in
            delivery.
          </p>
        </div>
      ) : null}
      {mixedRouting ? (
        <div
          role="group"
          aria-label="Keep selected parcels by status"
          className="flex flex-wrap gap-2"
        >
          {[...counts].map(([status, count]) => (
            <Button
              key={status}
              type="button"
              variant="outline"
              className="h-auto max-w-full whitespace-normal text-left"
              onClick={() => onKeepStatus(status)}
            >
              Keep {callQueueStatusLabel(status)} · {count}
            </Button>
          ))}
        </div>
      ) : (
        <ul aria-label="Selected parcels by status" className="flex flex-wrap gap-x-4 gap-y-1">
          {[...counts].map(([status, count]) => (
            <li key={status}>
              {callQueueStatusLabel(status)} · {count}
            </li>
          ))}
        </ul>
      )}
      <details>
        <summary className="cursor-pointer font-medium">View selected bookings</summary>
        <p className="mt-2 max-h-24 overflow-auto break-words text-muted-foreground">
          {rows.map((row) => row.bookingCode).join(', ')}
        </p>
      </details>
    </div>
  );
}
