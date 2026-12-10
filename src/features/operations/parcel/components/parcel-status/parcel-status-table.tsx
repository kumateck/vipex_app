import { Button } from '@/components/ui/button';
import { SelectionActions, ServerDataTable, pageMetaFromServer } from '@/shared/datatable';
import { FilterBar } from '@/shared/layout';
import type { ParcelStatusTableProps } from '../../types';
import type { ParcelSearchRow } from '../../api/parcel.api';
import { useParcelStatusColumns } from '../../hooks/use-parcel-status-columns';
import { PaymentTypeFilter } from './payment-type-filter';
import { ParcelSavedOutcomesFilter } from './parcel-saved-outcomes-filter';
import { CallQueuePrint } from './call-queue-print';
import { CallQueueStatusFilter } from './call-queue-status-filter';

const PAGE_SIZES = [10, 20, 30, 40, 50];
const getRowId = (row: ParcelSearchRow) => row.id;

/** Call-centre parcel list (shared server table). Paging, filters and selection live in `useParcelStatus`. */
export function ParcelStatusTable(props: ParcelStatusTableProps) {
  const {
    rows,
    loading,
    isSaving,
    companyId,
    branchId,
    searchInput,
    onSearchInputChange,
    onSearchSubmit,
    meta,
    page,
    pageSize,
    onPageChange,
    onPageSizeChange,
    refreshing,
    error,
    onRetry,
    paymentType,
    onPaymentTypeChange,
    includeSavedOutcomes,
    onIncludeSavedOutcomesChange,
  } = props;
  const selectedCount = props.selectedRows.length;
  const columns = useParcelStatusColumns(props);
  const { totalRows } = pageMetaFromServer(meta, { page, pageSize }, rows.length);
  const canSearch = Boolean(companyId && branchId);

  return (
    <ServerDataTable
      label="Parcels to call"
      tableId="parcel-status-call-centre"
      columns={columns}
      getRowId={getRowId}
      rows={rows}
      page={page}
      pageSize={pageSize}
      totalRows={totalRows}
      pageSizes={PAGE_SIZES}
      onPageChange={onPageChange}
      onPageSizeChange={onPageSizeChange}
      loading={loading}
      refreshing={refreshing}
      error={error}
      onRetry={onRetry}
      emptyTitle="No parcels need a call"
      selection={{
        selected: props.selectedIds,
        onChange: props.onSelectionChange,
        isSelectable: (row) => !isSaving && !loading && !row.callCenterCalledAt,
      }}
      bulkActions={
        <SelectionActions
          count={selectedCount}
          noun="parcel"
          busy={isSaving}
          onClear={() => props.onSelectionChange(new Set())}
        >
          <Button type="button" size="sm" onClick={props.onOpenBulk} disabled={isSaving || loading}>
            Record outcome for {selectedCount}
          </Button>
          <CallQueuePrint
            rows={props.selectedRows}
            selected
            page={meta.page}
            disabled={loading || isSaving}
          />
        </SelectionActions>
      }
      toolbar={
        <div className="space-y-2">
          <FilterBar
            filtersInDialog
            search={{
              value: searchInput,
              onChange: onSearchInputChange,
              placeholder: 'Search by tracking, booking, receiver name or phone',
              onSubmit: canSearch ? onSearchSubmit : () => undefined,
            }}
          >
            <CallQueueStatusFilter
              value={props.parcelStatus}
              onChange={props.onParcelStatusChange}
            />
            <PaymentTypeFilter value={paymentType} onChange={onPaymentTypeChange} />
            <ParcelSavedOutcomesFilter
              value={includeSavedOutcomes}
              onChange={onIncludeSavedOutcomesChange}
              disabled={isSaving}
            />
          </FilterBar>
          <CallQueuePrint
            rows={rows}
            selected={false}
            page={meta.page}
            disabled={loading || isSaving}
          />
        </div>
      }
    />
  );
}
