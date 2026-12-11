import { useMemo } from 'react';
import { RowActionsCell } from '@/shared/datatable';
import type { VxColumnDef } from '@/shared/datatable';
import { ViewParcelDetailsMenuItem } from '@/features/operations/parcel-details';
import { ParcelStatus } from '@/db/schemas/enums';
import type { ParcelSearchRow } from '../../api/parcel.api';
import type { ParcelSecondReceiverState } from '../../hooks';
import {
  ParcelContentCell,
  ParcelCustomerCell,
  ParcelRouteCell,
} from '../../components/parcel-party-route-cells';
import { ParcelTimestampsCell } from '../../components/parcel-timestamps';
import {
  HandoverDeliveryCell,
  HandoverPaymentCell,
  HandoverReferenceCell,
} from '../components/handover-cells';

/**
 * Columns: Reference (booking, tracking, consignment), Customer (receiver, 2nd receiver, sender),
 * Parcel, Route, Delivery (stage, rider, address), Payment, Dates, Action.
 * Sort keys are unchanged: `bookingCode` and `createdAt`.
 */
export function useCashierSecondReceiverColumns(
  receiver: Pick<ParcelSecondReceiverState, 'canManage' | 'open'>,
) {
  return useMemo<VxColumnDef<ParcelSearchRow>[]>(
    () => [
      {
        accessorKey: 'bookingCode',
        header: 'Reference',
        cell: ({ row }) => <HandoverReferenceCell parcel={row.original} />,
      },
      {
        id: 'customers',
        header: 'Customer',
        enableSorting: false,
        cell: ({ row }) => <ParcelCustomerCell parcel={row.original} showSecondReceiver />,
      },
      {
        id: 'description',
        header: 'Parcel',
        enableSorting: false,
        cell: ({ row }) => <ParcelContentCell parcel={row.original} />,
      },
      {
        id: 'route',
        header: 'Route',
        enableSorting: false,
        cell: ({ row }) => <ParcelRouteCell parcel={row.original} />,
      },
      {
        id: 'stage',
        header: 'Delivery',
        enableSorting: false,
        accessorFn: (row) =>
          row.status === ParcelStatus.DISPATCHED ? 'With rider' : 'Ready for dispatch',
        cell: ({ row, getValue }) => (
          <HandoverDeliveryCell parcel={row.original} stage={getValue<string>()} />
        ),
      },
      {
        id: 'payment',
        header: 'Payment',
        enableSorting: false,
        cell: ({ row }) => <HandoverPaymentCell parcel={row.original} />,
      },
      {
        accessorKey: 'createdAt',
        header: 'Dates',
        cell: ({ row }) => (
          <ParcelTimestampsCell
            createdAt={row.original.createdAt}
            receivedAt={row.original.receivedAt}
          />
        ),
      },
      {
        id: 'action',
        header: 'Action',
        enableSorting: false,
        cell: ({ row }) => (
          <RowActionsCell
            label="Parcel actions"
            actions={[
              {
                label: row.original.secondReceiverName
                  ? 'Change Second Receiver'
                  : 'Add Second Receiver',
                hidden: !receiver.canManage,
                onSelect: () => receiver.open(row.original),
              },
            ]}
          >
            <ViewParcelDetailsMenuItem parcelId={row.original.id} label="View Details" />
          </RowActionsCell>
        ),
      },
    ],
    [receiver.canManage, receiver.open],
  );
}
