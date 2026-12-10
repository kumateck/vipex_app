import { CALL_RESULT_LABELS } from '@/shared/shipments/call-center-attempt';
import { parcelStatusLabel } from '@/shared/shipments/parcel-status-labels';
import { ParcelHandoverNoteAction } from '@/features/operations/parcel-handover-note';
import { useMemo } from 'react';
import { StackedCell, type VxColumnDef } from '@/shared/datatable';
import { StatusBadge } from '@/shared/layout';
import type { ParcelSearchRow } from '../api/parcel.api';
import type { ParcelStatusTableProps } from '../types';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import {
  ParcelContentCell,
  ParcelCustomerCell,
  ParcelRouteCell,
} from '../components/parcel-party-route-cells';
import { ParcelStorageFeeBadge } from '../components/parcel-storage-fee-badge';
import { formatCurrency, formatReceivedAt } from '../components/parcel-status/utils';
import { ParcelStatusRowActions } from '../components/parcel-status/parcel-status-row-actions';

type Props = Pick<
  ParcelStatusTableProps,
  | 'isSaving'
  | 'loading'
  | 'selectedIds'
  | 'onToggleSelection'
  | 'onTogglePage'
  | 'onCallOutcome'
  | 'onResendNotification'
  | 'eligibleCount'
>;

export function useParcelStatusColumns({
  isSaving,
  loading,
  selectedIds,
  eligibleCount,
  selectedCount,
  onToggleSelection,
  onTogglePage,
  onCallOutcome,
  onResendNotification,
}: Props & { selectedCount: number }) {
  const pageChecked =
    selectedCount > 0 && (selectedCount === eligibleCount ? true : 'indeterminate');
  return useMemo<VxColumnDef<ParcelSearchRow>[]>(
    () => [
      {
        id: 'select',
        header: () => (
          <Checkbox
            aria-label="Select all open calls on this page"
            checked={pageChecked}
            disabled={isSaving || loading || eligibleCount === 0}
            onCheckedChange={(value) => onTogglePage(value === true)}
          />
        ),
        enableSorting: false,
        cell: ({ row }) => (
          <Checkbox
            aria-label={`Select ${row.original.bookingCode}`}
            checked={selectedIds.has(row.original.id)}
            disabled={isSaving || loading || Boolean(row.original.callCenterCalledAt)}
            onCheckedChange={(value) => onToggleSelection(row.original.id, value === true)}
          />
        ),
      },
      {
        id: 'rowNumber',
        header: 'No.',
        enableSorting: false,
        cell: ({ row }) => (
          <span className="tabular-nums text-muted-foreground">{row.index + 1}</span>
        ),
      },
      {
        id: 'booking',
        header: 'Booking',
        accessorFn: (row) => row.bookingCode,
        cell: ({ row }) => (
          <div className="leading-tight">
            <p className="font-medium">{row.original.bookingCode}</p>
            <ParcelHandoverNoteAction
              parcelId={row.original.id}
              hasHandoverNote={row.original.hasHandoverNote}
              handoverNoteCritical={row.original.handoverNoteCritical}
            />
            <p className="text-muted-foreground text-xs">
              Received {formatReceivedAt(row.original.receivedAt)}
            </p>
            <ParcelStorageFeeBadge storageChargePsw={row.original.storageChargePsw} />
          </div>
        ),
      },
      {
        id: 'parcel',
        header: 'Parcel',
        accessorFn: (row) => `${row.parcelDetails} ${row.parcelContent}`,
        cell: ({ row }) => <ParcelContentCell parcel={row.original} />,
      },
      {
        id: 'customer',
        header: 'Customer',
        cell: ({ row }) => <ParcelCustomerCell parcel={row.original} />,
      },
      {
        id: 'route',
        header: 'Route',
        cell: ({ row }) => <ParcelRouteCell parcel={row.original} />,
      },
      {
        id: 'receiverPayment',
        header: 'Payment',
        cell: ({ row }) => {
          const due = row.original.plannedToBePaidPsw > 0;
          return (
            <StackedCell
              lines={[
                {
                  label: 'Receiver pays',
                  value: due ? (
                    <Badge variant="secondary">Yes</Badge>
                  ) : (
                    <Badge variant="outline">No</Badge>
                  ),
                },
                due
                  ? { label: 'Amount', value: formatCurrency(row.original.plannedToBePaidPsw) }
                  : null,
              ]}
            />
          );
        },
      },
      {
        id: 'status',
        header: 'Status',
        accessorFn: (row) => parcelStatusLabel(row.status),
        cell: ({ row }) => {
          const { callCenterCalledAt, callCenterAttempt } = row.original;
          const contacted = callCenterAttempt
            ? callCenterAttempt.result === 'picked'
            : Boolean(callCenterCalledAt);
          const callLabel = callCenterAttempt
            ? CALL_RESULT_LABELS[callCenterAttempt.result]
            : contacted
              ? 'Called'
              : 'Not called';
          return (
            <StackedCell
              lines={[
                {
                  label: 'Call',
                  value: (
                    <StatusBadge tone={contacted ? 'success' : 'warning'}>{callLabel}</StatusBadge>
                  ),
                },
                { label: 'Parcel', value: parcelStatusLabel(row.original.status) },
                callCenterAttempt && !callCenterCalledAt
                  ? { label: 'Next', value: 'Follow-up needed' }
                  : null,
                callCenterAttempt?.note
                  ? {
                      label: 'Note',
                      value: (
                        <span className="max-w-xs whitespace-pre-wrap break-words">
                          {callCenterAttempt.note}
                        </span>
                      ),
                    }
                  : null,
              ]}
            />
          );
        },
      },
      {
        id: 'actions',
        header: 'Action',
        enableSorting: false,
        cell: ({ row }) => (
          <ParcelStatusRowActions
            parcel={row.original}
            isSaving={isSaving}
            onCallOutcome={onCallOutcome}
            onResendNotification={onResendNotification}
          />
        ),
      },
    ],
    [
      eligibleCount,
      isSaving,
      loading,
      onCallOutcome,
      onResendNotification,
      onTogglePage,
      onToggleSelection,
      pageChecked,
      selectedIds,
    ],
  );
}
