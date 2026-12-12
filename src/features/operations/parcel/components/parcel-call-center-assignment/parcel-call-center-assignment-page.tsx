import { useCallback, useState } from 'react';
import { Button } from '@/components/ui/button';
import { SelectionActions, ServerDataTable, pageMetaFromServer } from '@/shared/datatable';
import { ParcelPaymentTabs } from '../parcel-payment-tabs';
import { FilterBar, ListPage } from '@/shared/layout';
import { useCallCenterAssignmentWorkflow } from './use-call-center-assignment-workflow';
import { useCallCenterAssignmentColumns } from './use-call-center-assignment-columns';
import { useCallCenterBulkAssign } from './use-call-center-bulk-assign';
import type { ParcelRow } from './call-center-assignment-types';
import { AssignParcelDialog } from './assign-parcel-dialog';
import { BulkAssignParcelsDialog } from './bulk-assign-parcels-dialog';
import { PaymentStatusLegend } from '../parcel-processed-consignment';
import { ParcelSecondReceiverDialog } from '../../dialogs/parcel-second-receiver-dialog';
import { useParcelSecondReceiver } from '../../hooks/use-parcel-second-receiver';
import { DEFAULT_PAGE_SIZE } from '@/shared/datatable';

const getRowId = (row: ParcelRow) => row.id;

/** Call centre assignment (ERP list template). The search is sent on Enter / Search only. */
export function ParcelCallCenterAssignmentPage() {
  const { table, dialog } = useCallCenterAssignmentWorkflow();
  const [searchInput, setSearchInput] = useState('');
  const refetchList = table.refetch;
  const refreshList = useCallback(() => void refetchList(), [refetchList]);
  const secondReceiver = useParcelSecondReceiver(refreshList);
  const { setQuery, handleSearchSubmit } = table;
  const bulk = useCallCenterBulkAssign({
    staffId: dialog.selectedStaffId,
    onAssigned: () => {
      dialog.setSelectedParcel(null);
      void refetchList();
    },
  });

  const columns = useCallCenterAssignmentColumns({
    onOpenAssignDialog: table.openAssignDialog,
    onEditSecondReceiver: secondReceiver.open,
    canManageSecondReceiver: secondReceiver.canManage,
  });

  const page = table.query.page ?? 1;
  const pageSize = table.query.pageSize ?? DEFAULT_PAGE_SIZE;
  const meta = pageMetaFromServer(table.meta, { page, pageSize }, table.rows.length);
  const onPageChange = useCallback(
    (next: number) => setQuery((prev) => ({ ...prev, page: next })),
    [setQuery],
  );
  const onPageSizeChange = useCallback(
    (size: number) => setQuery((prev) => ({ ...prev, page: 1, pageSize: size })),
    [setQuery],
  );

  return (
    <ListPage
      title="Call Center Assignment"
      description="Assign parcels to call center representatives for outbound calling and follow-ups."
      actions={<PaymentStatusLegend />}
    >
      <ParcelPaymentTabs
        senderPaid={table.senderPaid}
        onChange={(next) => {
          bulk.setSelectedParcelIds(new Set());
          table.changePaymentTab(next);
        }}
      >
        <ServerDataTable
          label="Parcels for call centre assignment"
          tableId="parcel-call-center-assignment"
          columns={columns}
          getRowId={getRowId}
          columnToggle
          rows={table.rows}
          page={page}
          pageSize={pageSize}
          totalRows={meta.totalRows}
          onPageChange={onPageChange}
          onPageSizeChange={onPageSizeChange}
          loading={table.isLoading}
          refreshing={table.isRefreshing}
          error={table.hasError ? 'Parcels could not be loaded.' : null}
          onRetry={refreshList}
          selection={{ selected: bulk.selectedParcelIds, onChange: bulk.setSelectedParcelIds }}
          bulkActions={
            <SelectionActions
              count={bulk.selectedParcelIds.size}
              noun="parcel"
              onClear={() => bulk.setSelectedParcelIds(new Set())}
            >
              <Button type="button" size="sm" onClick={() => bulk.setBulkOpen(true)}>
                Assign {bulk.selectedParcelIds.size} to a representative
              </Button>
            </SelectionActions>
          }
          emptyTitle={table.query.search ? 'No parcels match this search' : 'No parcels to assign'}
          toolbar={
            <FilterBar
              search={{
                value: searchInput,
                onChange: setSearchInput,
                placeholder: 'Search by tracking, booking, telephone, or receiver name',
                onSubmit: () => handleSearchSubmit(searchInput),
              }}
              active={Boolean(table.query.search)}
              onReset={() => {
                setSearchInput('');
                handleSearchSubmit('');
              }}
            />
          }
        />
      </ParcelPaymentTabs>

      <AssignParcelDialog
        open={Boolean(dialog.selectedParcel)}
        parcel={dialog.selectedParcel}
        staffOptions={dialog.staffOptions}
        selectedStaffId={dialog.selectedStaffId}
        onStaffIdChange={dialog.setSelectedStaffId}
        isSaving={dialog.isSaving}
        onClose={() => dialog.setSelectedParcel(null)}
        onAssign={async () => {
          await dialog.handleAssignParcel();
          handleSearchSubmit(searchInput);
        }}
      />

      <ParcelSecondReceiverDialog state={secondReceiver} />

      <BulkAssignParcelsDialog
        open={bulk.bulkOpen}
        parcels={table.rows.filter((parcel) => bulk.selectedParcelIds.has(parcel.id))}
        staffOptions={dialog.staffOptions}
        selectedStaffId={dialog.selectedStaffId}
        onStaffIdChange={dialog.setSelectedStaffId}
        isSaving={bulk.isBulkSaving}
        onClose={() => bulk.setBulkOpen(false)}
        onAssign={bulk.assignSelected}
      />
    </ListPage>
  );
}
