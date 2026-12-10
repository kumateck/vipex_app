import { ServerDataTable, serverListProps } from '@/shared/datatable';
import { FilterBar, ListPage } from '@/shared/layout';
import type { ProcessedParcel } from '../../api/parcel.api';
import { ParcelReceiptActions } from '../parcel-receipt-actions';
import { ConsignmentPrintController } from './consignment-print-controller';
import { ConsignmentSelectionBar } from './consignment-selection-bar';
import { EditParcelDetailsDialog } from './edit-parcel-details-dialog';
import { PaymentStatusLegend } from './payment-status-legend';
import { ProcessedConsignmentFilters } from './processed-consignment-filters';
import { CONSIGNMENT_PAGE_SIZE_OPTIONS } from './processed-consignment-utils';
import { useProcessedConsignmentColumns } from './use-processed-consignment-columns';
import { useProcessedConsignmentWorkflow } from './use-processed-consignment-workflow';

const TITLE = 'Processed Parcels for Consignment';
const getRowId = (row: ProcessedParcel) => row.id;

export function ParcelProcessedConsignmentPage() {
  const { filters, list, selection, reprint, queueReprint, edit, consignment, load } =
    useProcessedConsignmentWorkflow();
  const { table } = list;
  const columns = useProcessedConsignmentColumns({
    rows: list.rows,
    rowNumberOffset: (table.page - 1) * table.pageSize,
    selection,
    branchNameById: filters.branchNameById,
    onEdit: edit.start,
    onReprint: queueReprint,
  });

  if (!filters.companyId) {
    return (
      <ListPage
        title={TITLE}
        description="A company and branch context is required to list processed parcels and create consignments."
      >
        {null}
      </ListPage>
    );
  }

  const listProps = serverListProps(
    table,
    list.listQuery,
    'Processed parcels could not be loaded.',
  );
  const searching = Boolean(table.request.search);
  const { lockedDestinationId, selectedIds } = selection;

  return (
    <ListPage
      title={TITLE}
      description={
        filters.isHeadOffice
          ? 'Filter by agency branch, destination branch, and optionally destination location.'
          : 'Use destination filters and create one consignment per destination branch.'
      }
      actions={<PaymentStatusLegend />}
      aboveTable={
        <>
          <ProcessedConsignmentFilters filters={filters} onLoad={load} />
          <ConsignmentSelectionBar
            selectedCount={selectedIds.size}
            lockedDestinationName={
              lockedDestinationId ? (filters.branchNameById.get(lockedDestinationId) ?? '-') : null
            }
            canCreate={
              selectedIds.size > 0 &&
              Boolean(lockedDestinationId) &&
              Boolean(filters.appliedSourceId) &&
              list.hasLoaded
            }
            isSubmitting={consignment.isSubmitting}
            onClear={selection.reset}
            onCreate={() => void consignment.create()}
          />
        </>
      }
    >
      <ServerDataTable
        label="Processed parcels"
        tableId="parcel-processed-consignment"
        columns={columns}
        getRowId={getRowId}
        pageSizes={CONSIGNMENT_PAGE_SIZE_OPTIONS}
        sorting={table.sorting}
        onSortingChange={table.onSortingChange}
        emptyTitle={
          !list.hasLoaded
            ? 'Choose filters and select Load Data'
            : searching
              ? 'No processed parcels match this search'
              : 'No processed parcels for these filters'
        }
        toolbar={
          <FilterBar
            search={{
              value: table.search,
              onChange: table.setSearch,
              placeholder: 'Search by tracking, booking, sender or receiver',
              onSubmit: table.submitSearch,
            }}
            active={searching}
            onReset={() => table.setSearch('')}
          />
        }
        {...listProps}
        rows={list.rows}
        loading={list.hasLoaded ? listProps.loading : false}
      />

      <EditParcelDetailsDialog {...edit.dialogProps} />

      {reprint.data ? (
        <ParcelReceiptActions
          data={reprint.data}
          autoPrint
          autoPrintSelection={reprint.selection}
          stickerCopies={reprint.stickerCopies}
          mode="reprint"
          onAutoPrintComplete={reprint.clear}
        />
      ) : null}
      <ConsignmentPrintController
        payload={consignment.printPayload}
        onPrinted={consignment.clearPrintPayload}
      />
    </ListPage>
  );
}
