import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select-searchable';
import { ClientDataTable, useClientSearch } from '@/shared/datatable';
import { FilterBar, ListPage, SummaryStrip } from '@/shared/layout';
import type { ParcelInternalTransferRow } from '../../api/parcel.api';
import { ParcelInternalTransferDetailsCard } from './parcel-internal-transfer-details-card';
import { transferSearchText } from './parcel-internal-transfer-utils';
import { useInternalTransferAck } from './use-internal-transfer-ack';
import { useParcelInternalTransferColumns } from './use-parcel-internal-transfer-columns';

const getRowId = (row: ParcelInternalTransferRow) => row.id;

/** Acknowledge internal transfers (ERP list template with a details panel). */
export function ParcelInternalTransferAcknowledgePage() {
  const state = useInternalTransferAck();
  const columns = useParcelInternalTransferColumns({
    onSelectTransfer: state.setSelectedTransferId,
  });
  const search = useClientSearch(state.transfers, transferSearchText);

  if (!state.canRead) {
    return (
      <ListPage
        title="Acknowledgement Restricted"
        description="Your role does not include permission to view parcel internal transfers."
      >
        {null}
      </ListPage>
    );
  }

  return (
    <ListPage
      title="Acknowledge Internal Transfers"
      description="Confirm when parcel batches physically reach this location, warehouse, or main branch."
      aboveTable={
        <SummaryStrip
          items={[
            { label: 'Pending Transfer Notes', value: state.transfers.length },
            { label: 'Pending Parcels To Receive', value: state.pendingParcelCount },
          ]}
        />
      }
    >
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_420px]">
        <ClientDataTable
          label="Pending transfers"
          tableId="parcel-internal-transfer-ack"
          columns={columns}
          getRowId={getRowId}
          rows={search.rows}
          initialPageSize={10}
          pageSizes={[10, 20, 50]}
          loading={state.listQuery.isLoading}
          refreshing={state.listQuery.isFetching && !state.listQuery.isLoading}
          error={
            state.listQuery.error
              ? 'Transfers waiting for acknowledgement could not be loaded.'
              : null
          }
          onRetry={() => void state.listQuery.refetch()}
          emptyTitle={
            search.searching
              ? 'No pending transfers match this search'
              : 'No transfers are waiting for acknowledgement'
          }
          toolbar={
            <FilterBar
              filtersInDialog
              search={{
                value: search.search,
                onChange: search.setSearch,
                placeholder: 'Search pending transfers',
              }}
              active={search.searching || Boolean(state.warehouseFilter)}
              onReset={() => {
                search.setSearch('');
                state.setWarehouseFilter('');
              }}
            >
              {!state.hasDefaultLocation ? (
                <Select
                  value={state.warehouseFilter || 'all'}
                  onValueChange={(value) => state.setWarehouseFilter(value === 'all' ? '' : value)}
                >
                  <SelectTrigger className="w-64" aria-label="Destination warehouse">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All pending branch transfers</SelectItem>
                    {state.warehouseOptions.map((warehouse) => (
                      <SelectItem key={warehouse.id} value={warehouse.id}>
                        {warehouse.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : null}
            </FilterBar>
          }
        />

        <ParcelInternalTransferDetailsCard
          details={state.details}
          selectedTransferId={state.selectedTransferId}
          isFetchingDetails={state.isFetchingDetails}
          canAcknowledge={state.canAcknowledge}
          isAcknowledging={state.isAcknowledging}
          onAcknowledge={() => void state.handleAcknowledge()}
        />
      </div>
    </ListPage>
  );
}
