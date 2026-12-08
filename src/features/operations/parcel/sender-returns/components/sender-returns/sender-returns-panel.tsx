import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { SenderReturnRow, SenderReturnView } from '@/shared/shipments/sender-return';
import { useSenderReturns } from '../../hooks/use-sender-returns';
import { SenderReturnReceiptDialog } from '../../dialogs/sender-return-receipt-dialog';
import { SenderReturnDialog } from '../../dialogs/sender-return-dialog';
import { ReceiveSenderReturnDialog } from '../../dialogs/receive-sender-return-dialog';

const actionLabel = {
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

export function SenderReturnsPanel({
  view,
  allowAction = true,
  canAddReturnCharge = false,
  initialSearch = '',
  rowActions,
}: {
  view: SenderReturnView;
  allowAction?: boolean;
  canAddReturnCharge?: boolean;
  initialSearch?: string;
  rowActions?: (row: SenderReturnRow) => ReactNode;
}) {
  const list = useSenderReturns(view, initialSearch);
  const completed = view === 'history' || view === 'cashier-history';
  const { currentData, isFetching, isError } = list.query;
  const meta = currentData?.meta;
  return (
    <div className="space-y-4">
      <form
        className="flex max-w-md gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          list.search();
        }}
      >
        <Input
          aria-label="Search sender returns"
          placeholder="Return tag, booking, tracking or sender"
          value={list.searchInput}
          maxLength={255}
          onChange={(event) => list.setSearchInput(event.target.value)}
        />
        <Button type="submit" variant="secondary">
          Search
        </Button>
      </form>
      {isError ? (
        <div role="alert" className="flex items-center gap-3">
          <p>Could not load sender returns.</p>
          <Button variant="outline" onClick={() => void list.query.refetch()}>
            Retry
          </Button>
        </div>
      ) : null}
      <div className="overflow-x-auto rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Booking / Return Tag</TableHead>
              <TableHead>Return Route</TableHead>
              <TableHead>Original Sender</TableHead>
              <TableHead>Parcel</TableHead>
              <TableHead>{completed ? 'Delivered to Sender' : 'Amount Due'}</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {currentData?.data.length ? (
              currentData.data.map((row) => (
                <TableRow key={row.id}>
                  <TableCell>
                    <div className="font-medium">{row.bookingCode}</div>
                    <div className="text-xs">{row.returnTag}</div>
                  </TableCell>
                  <TableCell>
                    {row.destinationName} → {row.sourceName}
                  </TableCell>
                  <TableCell>
                    {row.senderName}
                    <div className="text-xs">{row.senderTelephone}</div>
                  </TableCell>
                  <TableCell>{row.parcelDetails}</TableCell>
                  <TableCell>
                    {completed ? (
                      row.deliveredAt && ghanaTime.format(new Date(row.deliveredAt))
                    ) : (
                      <>
                        {`GHS ${((row.principalPsw + row.returnFeePsw) / 100).toFixed(2)}`}
                        {view === 'received' ? (
                          <div className="text-xs">
                            {row.principalPsw + row.returnFeePsw > 0
                              ? 'Receiver Cashier'
                              : 'Waiting for Pickup'}
                          </div>
                        ) : null}
                      </>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap justify-end gap-2">
                      {rowActions?.(row)}
                      {view === 'cashier-history' ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => list.setReceipt({ id: row.id, duplicate: true })}
                        >
                          Reprint Receipt
                        </Button>
                      ) : null}
                      {allowAction && actionLabel[view] ? (
                        <Button size="sm" onClick={() => list.setSelected(row)}>
                          {actionLabel[view]}
                        </Button>
                      ) : null}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={6}>
                  {isFetching ? 'Loading returns…' : 'No sender returns found.'}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      {meta ? (
        <div className="flex items-center justify-between gap-2 text-sm">
          <span>{meta.totalRecords} returns</span>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={list.page <= 1 || isFetching}
              onClick={() => list.setPage(list.page - 1)}
            >
              Previous
            </Button>
            <span>Page {list.page}</span>
            <Button
              size="sm"
              variant="outline"
              disabled={!meta.hasNextPage || isFetching}
              onClick={() => list.setPage(list.page + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      ) : null}
      {list.receipt ? (
        <SenderReturnReceiptDialog
          key={list.receipt.id}
          parcelId={list.receipt.id}
          duplicate={list.receipt.duplicate}
          onClose={() => list.setReceipt(null)}
        />
      ) : null}
      {list.selected ? (
        view === 'incoming' ? (
          <ReceiveSenderReturnDialog
            key={list.selected.id}
            row={list.selected}
            canAddReturnCharge={canAddReturnCharge}
            busy={list.busy}
            onClose={() => list.setSelected(null)}
            onSubmit={list.submit}
          />
        ) : (
          <SenderReturnDialog
            key={list.selected.id}
            row={list.selected}
            charged={view === 'cashier'}
            busy={list.busy}
            onClose={() => list.setSelected(null)}
            onSubmit={list.submit}
          />
        )
      ) : null}
    </div>
  );
}
