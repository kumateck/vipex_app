import {
  BatchSignatureRequests,
  ParcelBatchHandover,
} from '@/features/operations/parcel-batch-handover';
import { ServerDataTable, type VxColumnDef } from '@/shared/datatable';
import { FilterBar } from '@/shared/layout';
import type { ParcelSearchRow } from '../../api/parcel.api';
import { AwaitingPickupMatchesNotice } from './awaiting-pickup-matches-notice';
import { ReceiverHandoverList } from './receiver-handover-list';
import type { ReceiverCashierView } from './receiver-cashier-tabs';
import type { useParcelReceiverCashierWorkflow } from './use-parcel-receiver-cashier-workflow';
import { useReceiverCashierPaging } from './use-receiver-cashier-paging';

type Workflow = ReturnType<typeof useParcelReceiverCashierWorkflow>;

const getRowId = (row: ParcelSearchRow) => row.id;
const SEARCH_MAX_LENGTH = 100;

/** Search, then for the awaiting / delivered / signatures tabs: batch handover, pending handovers and the parcel table. */
export function ReceiverCashierListPanel({
  view,
  workflow,
  columns,
  onShowAwaiting,
}: {
  view: ReceiverCashierView;
  workflow: Workflow;
  columns: VxColumnDef<ParcelSearchRow>[];
  onShowAwaiting: () => void;
}) {
  const { context, table, dialog } = workflow;
  const search = table.query.search;
  const paging = useReceiverCashierPaging(
    table,
    !table.isDelivered && !context.isPickupQueueEnabled,
  );

  return (
    <>
      {context.branchId && view === 'awaiting' ? (
        <ParcelBatchHandover key={context.branchId} workflow="receiver-cashier" />
      ) : null}
      {/* Search sits above the handover lists it also filters, as before the table move. */}
      <FilterBar
        search={{
          value: table.searchInput,
          onChange: (value) => table.setSearchInput(value.slice(0, SEARCH_MAX_LENGTH)),
          placeholder: 'Search by tracking, booking, telephone, or receiver name',
          onSubmit: table.handleSearchSubmit,
        }}
      />
      {view === 'signatures' && search && table.rows.length ? (
        <AwaitingPickupMatchesNotice
          count={table.listQuery.currentData?.meta?.totalRecords ?? table.rows.length}
          isLowerBound={table.listQuery.currentData?.meta?.totalRecordsIsLowerBound}
          search={search}
          onShow={onShowAwaiting}
        />
      ) : null}
      {context.branchId && view === 'signatures' ? (
        <BatchSignatureRequests
          key={context.branchId}
          workflow="receiver-cashier"
          search={search}
        />
      ) : null}
      {context.branchId && !table.isDelivered ? (
        <ReceiverHandoverList
          key={`${context.branchId}:${search ?? ''}`}
          enabled={context.requireSignature || view === 'signatures'}
          search={search}
          onOpen={dialog.openPendingHandover}
        />
      ) : null}
      {view === 'signatures' ? null : (
        <ServerDataTable
          label="Receiver cashier parcels"
          tableId="parcel-receiver-cashier"
          columns={columns}
          getRowId={getRowId}
          emptyTitle={search ? 'No parcels match this search' : 'No parcels to show'}
          {...paging}
        />
      )}
    </>
  );
}
