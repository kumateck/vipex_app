import { memo } from 'react';
import { ParcelStorageClearanceStatus as Status } from '@/db/schemas/enums';
import { cn } from '@/lib/utils';
import { describeStorageClearanceStatus, formatStorageClearanceStatus } from '../utils';

const TONES: Record<number, string> = {
  [Status.PENDING_APPROVAL]:
    'border-status-neutral/60 bg-status-neutral-surface text-status-neutral',
  [Status.APPROVED_FOR_FINANCE]: 'border-status-info/60 bg-status-info-surface text-status-info',
  [Status.RETURNED_FOR_REVIEW]:
    'border-status-warning/60 bg-status-warning-surface text-status-warning',
  [Status.REJECTED]: 'border-status-danger/60 bg-status-danger-surface text-status-danger',
  [Status.EXECUTED]: 'border-status-success/60 bg-status-success-surface text-status-success',
};

/** One-line status pill plus what the status means for the parcel's storage balance. */
export const StorageClearanceStatusBadge = memo(function StorageClearanceStatusBadge({
  status,
}: {
  status: number;
}) {
  return (
    <div className="min-w-40 space-y-1">
      <span
        className={cn(
          'inline-flex whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium',
          TONES[status] ?? 'border-border text-foreground',
        )}
      >
        {formatStorageClearanceStatus(status)}
      </span>
      <p className="text-xs text-muted-foreground">{describeStorageClearanceStatus(status)}</p>
    </div>
  );
});
