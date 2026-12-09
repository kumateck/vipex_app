import { Checkbox } from '@/components/ui/checkbox';
import { CALL_RESULT_LABELS } from '@/shared/shipments/call-center-attempt';
import { pickupOfficeLabel } from '@/shared/shipments/receiving-office';
import { ParcelHandoverNoteAction } from '@/features/operations/parcel-handover-note';
import { useMemo } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import type { ParcelSearchRow } from '../api/parcel.api';
import type { ParcelStatusTableProps } from '../types';
import { Badge } from '@/components/ui/badge';
import { CallSenderBadge } from '../components/call-sender-badge';
import { ParcelStorageFeeBadge } from '../components/parcel-storage-fee-badge';
import { STATUS_LABELS } from '../components/parcel-status/constants';
import { formatCurrency, formatPhones, formatReceivedAt } from '../components/parcel-status/utils';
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
  return useMemo<ColumnDef<ParcelSearchRow>[]>(
    () => [
      {
        id: 'selection',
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
        cell: ({ row }) => (
          <div className="leading-tight">
            <p className="font-medium">{row.original.parcelDetails || '-'}</p>
            <p className="text-muted-foreground text-xs">{row.original.parcelContent || '-'}</p>
          </div>
        ),
      },
      {
        id: 'receiver',
        header: 'Receiver',
        cell: ({ row }) => (
          <div className="leading-tight">
            <div className="flex items-center gap-1.5">
              <p className="font-medium">{row.original.receiverName ?? '-'}</p>
              <CallSenderBadge
                callSender={row.original.callSender}
                className="h-5 px-1.5 text-[10px]"
              />
            </div>
            {row.original.relatedStaffNameSnapshot ? (
              <p className="text-xs">Receiving staff: {row.original.relatedStaffNameSnapshot}</p>
            ) : null}
            <p className="text-muted-foreground text-xs">
              {formatPhones(row.original.receiverPhone, row.original.receiverPhone2)}
            </p>
          </div>
        ),
      },
      {
        id: 'source',
        header: 'Source',
        cell: ({ row }) => (
          <div className="leading-tight">
            <p className="font-medium">{row.original.sourceLocationName ?? '-'}</p>
            <p className="text-muted-foreground text-xs">{row.original.sourceName ?? '-'}</p>
          </div>
        ),
      },
      {
        id: 'destination',
        header: 'Destination',
        cell: ({ row }) => (
          <div className="leading-tight">
            <p className="font-medium">
              {pickupOfficeLabel(
                row.original.pickupLocationName,
                row.original.receivingOfficeName,
              ) || '-'}
            </p>
            <p className="text-muted-foreground text-xs">{row.original.destinationName ?? '-'}</p>
          </div>
        ),
      },
      {
        id: 'receiverPayment',
        header: 'Receiver Pays',
        cell: ({ row }) =>
          row.original.plannedToBePaidPsw > 0 ? (
            <div className="space-y-1">
              <Badge variant="secondary">Yes</Badge>
              <p className="text-xs text-muted-foreground">
                {formatCurrency(row.original.plannedToBePaidPsw)}
              </p>
            </div>
          ) : (
            <Badge variant="outline">No</Badge>
          ),
      },
      {
        id: 'status',
        header: 'Status',
        accessorFn: (row) => STATUS_LABELS[row.status] ?? String(row.status),
        cell: ({ row }) => {
          const { callCenterCalledAt, callCenterAttempt } = row.original;
          const contacted = callCenterAttempt
            ? callCenterAttempt.result === 'picked'
            : Boolean(callCenterCalledAt);
          return (
            <div className="space-y-1">
              <Badge
                variant="outline"
                className={
                  contacted ? 'border-green-600 text-green-600' : 'border-amber-500 text-amber-600'
                }
              >
                {callCenterAttempt
                  ? CALL_RESULT_LABELS[callCenterAttempt.result]
                  : contacted
                    ? 'Called'
                    : 'Not called'}
              </Badge>
              <p className="text-xs text-muted-foreground">
                {STATUS_LABELS[row.original.status] ?? String(row.original.status)}
              </p>
              {callCenterAttempt && !callCenterCalledAt ? (
                <p className="text-xs text-muted-foreground">Follow-up needed</p>
              ) : null}
              {callCenterAttempt?.note ? (
                <p className="max-w-xs whitespace-pre-wrap break-words text-xs">
                  {callCenterAttempt.note}
                </p>
              ) : null}
            </div>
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
