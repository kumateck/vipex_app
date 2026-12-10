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
import { STATUS_LABELS } from '../components/parcel-status/constants';
import {
  canChangeCallOutcome,
  formatCurrency,
  formatReceivedAt,
} from '../components/parcel-status/utils';
import { ParcelStatusRowActions } from '../components/parcel-status/parcel-status-row-actions';

type Props = Pick<
  ParcelStatusTableProps,
  | 'rows'
  | 'isSaving'
  | 'selectedParcelIds'
  | 'onSelectAll'
  | 'onToggleParcel'
  | 'onCallOutcome'
  | 'onMarkCalled'
  | 'onReturnToPickup'
  | 'onResendNotification'
>;

export function useParcelStatusColumns({
  rows,
  isSaving,
  selectedParcelIds,
  onSelectAll,
  onToggleParcel,
  onCallOutcome,
  onMarkCalled,
  onReturnToPickup,
  onResendNotification,
}: Props) {
  return useMemo<VxColumnDef<ParcelSearchRow>[]>(
    () => [
      {
        id: 'select',
        header: () => (
          <Checkbox
            checked={
              rows.some((row) => !row.callCenterCalledAt && canChangeCallOutcome(row.status)) &&
              rows
                .filter((row) => !row.callCenterCalledAt && canChangeCallOutcome(row.status))
                .every((row) => selectedParcelIds.has(row.id))
            }
            onCheckedChange={(checked) => onSelectAll(checked === true)}
            aria-label="Select all parcels"
          />
        ),
        enableSorting: false,
        cell: ({ row }) => (
          <Checkbox
            disabled={
              isSaving ||
              Boolean(row.original.callCenterCalledAt) ||
              !canChangeCallOutcome(row.original.status)
            }
            checked={selectedParcelIds.has(row.original.id)}
            onCheckedChange={(checked) => onToggleParcel(row.original.id, checked === true)}
            aria-label={`Select ${row.original.bookingCode}`}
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
        accessorFn: (row) => STATUS_LABELS[row.status] ?? String(row.status),
        cell: ({ row }) => {
          const contacted = Boolean(row.original.callCenterCalledAt);
          return (
            <StackedCell
              lines={[
                {
                  label: 'Call',
                  value: (
                    <StatusBadge tone={contacted ? 'success' : 'warning'}>
                      {contacted ? 'Contacted' : 'Not Contacted'}
                    </StatusBadge>
                  ),
                },
                {
                  label: 'Parcel',
                  value: STATUS_LABELS[row.original.status] ?? String(row.original.status),
                },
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
            onMarkCalled={onMarkCalled}
            onReturnToPickup={onReturnToPickup}
            onResendNotification={onResendNotification}
          />
        ),
      },
    ],
    [
      isSaving,
      onCallOutcome,
      onResendNotification,
      onMarkCalled,
      onReturnToPickup,
      onSelectAll,
      onToggleParcel,
      rows,
      selectedParcelIds,
    ],
  );
}
