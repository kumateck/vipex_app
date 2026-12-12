import { useMemo } from 'react';
import { Button } from '@/components/ui/button';
import {
  RowActionsCell,
  StackedCell,
  type RowMenuAction,
  type VxColumnDef,
} from '@/shared/datatable';
import type { SenderReturnRow, SenderReturnView } from '@/shared/shipments/sender-return';

const ACTION_LABEL: Record<SenderReturnView, string> = {
  incoming: 'Receive at Source',
  pickup: 'Deliver to Sender',
  'cashier-history': '',
  cashier: 'Collect and Deliver',
  received: '',
  history: '',
};
const ghanaTime = new Intl.DateTimeFormat('en-GH', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Africa/Accra',
});
const amountDue = (row: SenderReturnRow) => row.principalPsw + row.returnFeePsw;

interface Options {
  view: SenderReturnView;
  allowAction: boolean;
  rowActions?: ((row: SenderReturnRow) => RowMenuAction[]) | undefined;
  onAction: (row: SenderReturnRow) => void;
  onReprint: (row: SenderReturnRow) => void;
}

/**
 * Columns: Booking (Booking, Return tag), Route (From, To), Sender (Name, Telephone), Parcel,
 * Amount (or Delivered on completed views), Actions. The endpoint does not sort.
 */
export function useSenderReturnColumns({
  view,
  allowAction,
  rowActions,
  onAction,
  onReprint,
}: Options) {
  return useMemo<VxColumnDef<SenderReturnRow>[]>(() => {
    const completed = view === 'history' || view === 'cashier-history';
    return [
      {
        id: 'booking',
        header: 'Booking',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Booking', value: row.original.bookingCode, strong: true },
              { label: 'Return tag', value: row.original.returnTag },
            ]}
          />
        ),
      },
      {
        id: 'route',
        header: 'Route',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'From', value: row.original.destinationName, strong: true },
              { label: 'To', value: row.original.sourceName },
            ]}
          />
        ),
      },
      {
        id: 'sender',
        header: 'Sender',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Name', value: row.original.senderName, strong: true },
              { label: 'Telephone', value: row.original.senderTelephone },
            ]}
          />
        ),
      },
      { id: 'parcel', header: 'Parcel', cell: ({ row }) => row.original.parcelDetails },
      completed
        ? {
            id: 'delivered',
            header: 'Delivered',
            cell: ({ row }) =>
              row.original.deliveredAt
                ? ghanaTime.format(new Date(row.original.deliveredAt))
                : null,
          }
        : {
            id: 'amount',
            header: 'Amount',
            cell: ({ row }) => (
              <StackedCell
                lines={[
                  {
                    label: 'Due',
                    value: `GHS ${(amountDue(row.original) / 100).toFixed(2)}`,
                    strong: true,
                  },
                  view === 'received'
                    ? {
                        label: 'Handover',
                        value:
                          amountDue(row.original) > 0 ? 'Receiver Cashier' : 'Waiting for Pickup',
                      }
                    : null,
                ]}
              />
            ),
          },
      {
        id: 'actions',
        header: 'Actions',
        cell: ({ row }) => (
          <RowActionsCell
            label="Return actions"
            primary={
              allowAction && ACTION_LABEL[view] ? (
                <Button size="sm" onClick={() => onAction(row.original)}>
                  {ACTION_LABEL[view]}
                </Button>
              ) : null
            }
            actions={[
              ...(rowActions?.(row.original) ?? []),
              {
                label: 'Reprint Receipt',
                hidden: view !== 'cashier-history',
                onSelect: () => onReprint(row.original),
              },
            ]}
          />
        ),
      },
    ];
  }, [view, allowAction, rowActions, onAction, onReprint]);
}
