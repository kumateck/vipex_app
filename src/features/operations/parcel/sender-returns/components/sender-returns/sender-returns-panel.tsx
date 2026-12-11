import { useCallback } from 'react';
import type { RowMenuAction } from '@/shared/datatable';
import { ServerDataTable, serverListProps } from '@/shared/datatable';
import { FilterBar } from '@/shared/layout';
import type { SenderReturnRow, SenderReturnView } from '@/shared/shipments/sender-return';
import { SENDER_RETURNS_PAGE_SIZE, useSenderReturns } from '../../hooks/use-sender-returns';
import { SenderReturnReceiptDialog } from '../../dialogs/sender-return-receipt-dialog';
import { SenderReturnDialog } from '../../dialogs/sender-return-dialog';
import { useSenderReturnColumns } from './use-sender-return-columns';
import { ReceiveSenderReturnDialog } from '../../dialogs/receive-sender-return-dialog';

const PAGE_SIZES = [SENDER_RETURNS_PAGE_SIZE];
const getRowId = (row: SenderReturnRow) => row.id;

/** Sender returns for one view (source receiving, pickup, cashier or history). */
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
  rowActions?: (row: SenderReturnRow) => RowMenuAction[];
}) {
  const list = useSenderReturns(view, initialSearch);
  const { setSelected, setReceipt } = list;
  const onReprint = useCallback(
    (row: SenderReturnRow) => setReceipt({ id: row.id, duplicate: true }),
    [setReceipt],
  );
  const columns = useSenderReturnColumns({
    view,
    allowAction,
    rowActions,
    onAction: setSelected,
    onReprint,
  });
  return (
    <>
      <ServerDataTable
        label="Sender returns"
        tableId={`sender-returns-${view}`}
        columns={columns}
        getRowId={getRowId}
        pageSizes={PAGE_SIZES}
        emptyTitle="No sender returns found."
        toolbar={
          <FilterBar
            search={{
              value: list.searchInput,
              onChange: list.setSearchInput,
              onSubmit: list.search,
              label: 'Search sender returns',
              placeholder: 'Return tag, booking, tracking or sender',
            }}
          />
        }
        {...serverListProps(list.table, list.query, 'Could not load sender returns.')}
      />
      {list.receipt ? (
        <SenderReturnReceiptDialog
          key={list.receipt.id}
          parcelId={list.receipt.id}
          duplicate={list.receipt.duplicate}
          onClose={() => setReceipt(null)}
        />
      ) : null}
      {list.selected ? (
        view === 'incoming' ? (
          <ReceiveSenderReturnDialog
            key={list.selected.id}
            row={list.selected}
            canAddReturnCharge={canAddReturnCharge}
            busy={list.busy}
            onClose={() => setSelected(null)}
            onSubmit={list.submit}
          />
        ) : (
          <SenderReturnDialog
            key={list.selected.id}
            row={list.selected}
            charged={view === 'cashier'}
            busy={list.busy}
            onClose={() => setSelected(null)}
            onSubmit={list.submit}
          />
        )
      ) : null}
    </>
  );
}
