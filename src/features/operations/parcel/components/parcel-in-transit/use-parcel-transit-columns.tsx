import { ParcelHandoverNoteAction } from '@/features/operations/parcel-handover-note';
import { PaymentMethod } from '@/db/schemas/enums';
import { useMemo } from 'react';
import { TwoLineCell, type VxColumnDef } from '@/shared/datatable';
import type { ParcelSearchRow } from '../../api/parcel.api';
import {
  ParcelContentCell,
  ParcelCustomerCell,
  ParcelRouteCell,
} from '../parcel-party-route-cells';
import { ParcelStorageFeeBadge } from '../parcel-storage-fee-badge';
import { getConsignmentPaymentStatus } from '../parcel-processed-consignment/payment-status';
import { ParcelTransitActions } from './parcel-transit-actions';
import { formatDate, formatCurrency, formatConsignmentLabel } from './parcel-transit.utils';
import type { useParcelTransitWorkflow } from './use-parcel-transit-workflow';

/**
 * Columns: No., Booking, Parcel, Customer, Route, Consignment (number, sent,
 * remaining), Action. Incoming rows are ticked with the table's own selection column. Sort keys are unchanged: `booking`, `parcel`, `consignment`.
 */
export function useParcelTransitColumns(workflow: ReturnType<typeof useParcelTransitWorkflow>) {
  const { rowNumberOffset, branchNameById, isUpdatingStatus } = workflow;
  return useMemo<VxColumnDef<ParcelSearchRow>[]>(
    () => [
      {
        id: 'rowNumber',
        header: 'No.',
        enableSorting: false,
        cell: ({ row }) => (
          <span className="tabular-nums text-muted-foreground">
            {rowNumberOffset + row.index + 1}
          </span>
        ),
      },
      {
        id: 'booking',
        header: 'Booking',
        accessorFn: (row) => row.bookingCode,
        cell: ({ row }) => {
          const paymentStatus = getConsignmentPaymentStatus(row.original);
          return (
            <div className="flex items-center gap-2">
              <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${paymentStatus.dotClassName}`} />
              <span className="font-medium">{row.original.bookingCode}</span>
              <ParcelHandoverNoteAction
                parcelId={row.original.id}
                hasHandoverNote={row.original.hasHandoverNote}
                handoverNoteCritical={row.original.handoverNoteCritical}
              />
              <ParcelStorageFeeBadge storageChargePsw={row.original.storageChargePsw} />
            </div>
          );
        },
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
        cell: ({ row }) => (
          <ParcelRouteCell
            parcel={{
              ...row.original,
              sourceName: row.original.sourceName ?? branchNameById.get(row.original.sourceId),
              destinationName:
                row.original.destinationName ?? branchNameById.get(row.original.destinationId),
            }}
          />
        ),
      },
      {
        id: 'consignment',
        header: 'Consignment',
        accessorFn: (row) => formatConsignmentLabel(row.consignmentSerialForDay),
        cell: ({ row }) => {
          const outstandingPsw =
            row.original.method === PaymentMethod.CREDIT
              ? 0
              : Math.max(row.original.plannedToBePaidPsw ?? 0, 0);
          return (
            <TwoLineCell
              srLabel="Consignment"
              primary={formatConsignmentLabel(row.original.consignmentSerialForDay)}
              secondary={[
                `Sent ${row.original.method === PaymentMethod.CREDIT ? 'on credit · ' : ''}${formatDate(row.original.consignmentCreatedAt)}`,
                outstandingPsw > 0 ? `${formatCurrency(outstandingPsw)} remaining` : null,
              ]}
            />
          );
        },
      },
      {
        id: 'actions',
        header: 'Action',
        enableSorting: false,
        cell: ({ row }) => <ParcelTransitActions parcel={row.original} workflow={workflow} />,
      },
    ],
    [branchNameById, isUpdatingStatus, rowNumberOffset, workflow],
  );
}
