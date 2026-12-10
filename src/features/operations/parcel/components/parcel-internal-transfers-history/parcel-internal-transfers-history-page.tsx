import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ClientDataTable, useClientSearch } from '@/shared/datatable';
import { FilterBar, ListPage, SummaryStrip } from '@/shared/layout';
import type { ParcelInternalTransferRow } from '../../api/parcel.api';
import { CancelTransferPanel } from './cancel-transfer-panel';
import { ParcelInternalTransfersHistoryPreviewCard } from './parcel-internal-transfers-history-preview-card';
import { transferHistorySearchText } from './parcel-internal-transfers-history-utils';
import { useInternalTransfersHistory } from './use-internal-transfers-history';
import { useParcelInternalTransfersHistoryColumns } from './use-parcel-internal-transfers-history-columns';

const getRowId = (row: ParcelInternalTransferRow) => row.id;

/** Parcel internal transfer history (ERP list template). */
export function ParcelInternalTransfersHistoryPage() {
  const navigate = useNavigate();
  const state = useInternalTransfersHistory();
  const columns = useParcelInternalTransfersHistoryColumns({
    canCancel: state.canCancel,
    onViewTransfer: state.setSelectedTransferId,
    onCancelTransfer: state.cancel.setTransferId,
  });
  const search = useClientSearch(state.transfers, transferHistorySearchText);

  if (!state.canRead) {
    return (
      <ListPage
        title="Internal Transfers Restricted"
        description="Your role does not include permission to view parcel internal transfers."
      >
        {null}
      </ListPage>
    );
  }

  return (
    <ListPage
      title="Parcel Internal Transfer History"
      description="Review transfer notes, statuses, and print handover slips."
      actions={
        <Button variant="outline" onClick={() => navigate('/parcels/internal-transfers')}>
          Create Transfer
        </Button>
      }
      aboveTable={
        <SummaryStrip
          items={[
            { label: 'Pending Transfers', value: state.counts.pending },
            { label: 'Acknowledged Transfers', value: state.counts.acknowledged },
            { label: 'Cancelled Transfers', value: state.counts.cancelled },
          ]}
        />
      }
    >
      <ClientDataTable
        label="Transfer history"
        tableId="parcel-internal-transfers-history"
        columns={columns}
        getRowId={getRowId}
        rows={search.rows}
        initialPageSize={10}
        pageSizes={[10, 20, 50]}
        loading={state.listQuery.isLoading}
        refreshing={state.listQuery.isFetching && !state.listQuery.isLoading}
        error={state.listQuery.error ? 'Transfer history could not be loaded.' : null}
        onRetry={() => void state.listQuery.refetch()}
        emptyTitle={
          search.searching ? 'No transfers match this search' : 'No internal transfers yet'
        }
        toolbar={
          <FilterBar
            search={{
              value: search.search,
              onChange: search.setSearch,
              placeholder: 'Search transfers',
            }}
            active={search.searching}
            onReset={() => search.setSearch('')}
          />
        }
      />
      <CancelTransferPanel cancel={state.cancel} />
      <ParcelInternalTransfersHistoryPreviewCard
        selectedTransferId={state.selectedTransferId}
        details={state.details}
        isFetchingDetails={state.isFetchingDetails}
        onClosePreview={() => state.setSelectedTransferId('')}
      />
    </ListPage>
  );
}
