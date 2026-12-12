import { useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { ViewParcelDetailsMenuItem } from '@/features/operations/parcel-details';
import { StackedCell, type VxColumnDef, RowActionsCell } from '@/shared/datatable';
import type { ParcelStorageClearanceRow } from '../types';
import { formatStorageMoney, isStorageClearanceActionAllowed } from '../utils';
import { StorageClearanceStatusBadge } from './storage-clearance-status-badge';

type Row = ParcelStorageClearanceRow;
export type StorageClearanceColumnOptions = {
  canApprove?: boolean;
  canExecute?: boolean;
  onSelect?: (row: Row) => void;
  onApprove?: (row: Row) => void;
  onReject?: (row: Row) => void;
  onReturn?: (row: Row) => void;
  onExecute?: (row: Row) => void;
  requesterId?: string;
  onResubmit?: (row: Row) => void;
  /** Requests actioned in this session; their buttons hide before the list refetches. */
  completedIds?: ReadonlySet<string>;
};

/**
 * Columns: Parcel (Booking, Tracking), Customer (Receiver, Sender), Days (Requested, Accrued),
 * Request (Amount, Reason, By), Status, Action. The list endpoint does not sort.
 */
export function useStorageClearanceColumns(options: StorageClearanceColumnOptions) {
  const {
    canApprove,
    canExecute,
    onSelect,
    onApprove,
    onReject,
    onReturn,
    onExecute,
    requesterId,
    onResubmit,
    completedIds,
  } = options;
  return useMemo<VxColumnDef<Row>[]>(
    () => [
      {
        id: 'parcel',
        header: 'Parcel',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              {
                label: 'Booking',
                strong: true,
                value: (
                  <button
                    type="button"
                    className="text-left font-medium underline-offset-2 hover:underline"
                    onClick={() => onSelect?.(row.original)}
                  >
                    {row.original.bookingCode}
                  </button>
                ),
              },
              { label: 'Tracking', value: row.original.trackingCode },
            ]}
          />
        ),
      },
      {
        id: 'customer',
        header: 'Customer',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Receiver', value: row.original.receiverName, strong: true },
              { label: 'Sender', value: row.original.senderName },
            ]}
          />
        ),
      },
      {
        id: 'days',
        header: 'Days',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              {
                label: 'Requested',
                value: row.original.executedDays ?? row.original.requestedDays,
                strong: true,
              },
              { label: 'Accrued', value: row.original.accruedDaysAtRequest },
            ]}
          />
        ),
      },
      {
        id: 'request',
        header: 'Request',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              {
                label: 'Amount',
                value: formatStorageMoney(
                  row.original.executedAmountPsw ?? row.original.requestedAmountPsw,
                ),
                strong: true,
              },
              { label: 'Reason', value: row.original.reason },
              { label: 'By', value: row.original.requestedByName },
            ]}
          />
        ),
      },
      {
        id: 'status',
        header: 'Status',
        cell: ({ row }) => <StorageClearanceStatusBadge status={row.original.status} />,
      },
      {
        id: 'action',
        header: 'Action',
        cell: ({ row: { original: row } }) => {
          const done = completedIds?.has(row.id);
          const approvable =
            !done && canApprove && isStorageClearanceActionAllowed('approve', row.status);
          const executable =
            !done && canExecute && isStorageClearanceActionAllowed('execute', row.status);
          const resubmittable = row.status === 2 && onResubmit && row.requestedBy === requesterId;
          return (
            <RowActionsCell
              label="Clearance actions"
              primary={
                approvable ? (
                  <Button size="sm" onClick={() => onApprove?.(row)}>
                    Approve
                  </Button>
                ) : executable ? (
                  <Button size="sm" onClick={() => onExecute?.(row)}>
                    Execute
                  </Button>
                ) : resubmittable ? (
                  <Button size="sm" onClick={() => onResubmit(row)}>
                    Review & Resubmit
                  </Button>
                ) : null
              }
              actions={[
                {
                  label: 'Review & Resubmit',
                  hidden: !resubmittable || approvable || executable,
                  onSelect: () => onResubmit?.(row),
                },
                {
                  label: 'Return for Review',
                  hidden: !executable,
                  onSelect: () => onReturn?.(row),
                },
                {
                  label: 'Reject',
                  destructive: true,
                  hidden: !(approvable || executable),
                  onSelect: () => onReject?.(row),
                },
              ]}
            >
              <ViewParcelDetailsMenuItem parcelId={row.parcelId} label="View Parcel" />
            </RowActionsCell>
          );
        },
      },
    ],
    [
      canApprove,
      canExecute,
      completedIds,
      onApprove,
      onExecute,
      onReject,
      onResubmit,
      onReturn,
      onSelect,
      requesterId,
    ],
  );
}
