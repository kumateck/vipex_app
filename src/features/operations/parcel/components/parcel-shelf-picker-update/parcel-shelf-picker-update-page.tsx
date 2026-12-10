import { getErrorMessage as getApplicationErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { ServerDataTable } from '@/shared/datatable';
import { FilterBar, ListPage } from '@/shared/layout';
import { ParcelPaymentTabs } from '../parcel-payment-tabs';
import { useShelfPickerUpdateWorkflow } from './use-shelf-picker-update-workflow';
import { toast } from 'sonner';
import { useShelfPickerUpdateColumns } from './use-shelf-picker-update-columns';
import type { ParcelRow } from './shelf-picker-update-types';
import { UpdateShelfPickerDialog } from './update-shelf-picker-dialog';
import { PaymentStatusLegend } from '../parcel-processed-consignment';
import { EditIncomingTransitParcelDialog } from '../parcel-in-transit/edit-incoming-transit-parcel-dialog';
import { ParcelSecondReceiverDialog } from '../../dialogs/parcel-second-receiver-dialog';

const getParcelRowId = (parcel: ParcelRow) => parcel.id;

export function ParcelShelfPickerUpdatePage() {
  const workflow = useShelfPickerUpdateWorkflow();
  const { context, table, dialog, edit, secondReceiver } = workflow;

  const columns = useShelfPickerUpdateColumns({
    isPickupQueueEnabled: context.isPickupQueueEnabled,
    onOpenUpdateDialog: table.openUpdateDialog,
    onEdit: edit.openEditDialog,
    onEditSecondReceiver: secondReceiver.open,
    canManageSecondReceiver: secondReceiver.canManage,
    onRequestDelivery: table.handleRequestDelivery,
    onMenuOpenChange: table.onMenuOpenChange,
    isRequestingDelivery: table.isRequestingDelivery,
    canRequestDelivery: table.canRequestDelivery,
  });

  return (
    <ListPage
      title="Shelf Picker Update"
      description="Assign shelf pickers to parcels eligible for office pickup."
      actions={<PaymentStatusLegend />}
    >
      <ParcelPaymentTabs senderPaid={table.senderPaid} onChange={table.changePaymentTab}>
        <ServerDataTable
          label="Parcels eligible for office pickup"
          tableId="parcel-shelf-picker-update"
          columns={columns}
          getRowId={getParcelRowId}
          rows={table.rows}
          page={table.page}
          pageSize={table.pageSize}
          totalRows={table.totalRows}
          onPageChange={table.onPageChange}
          onPageSizeChange={table.onPageSizeChange}
          loading={table.isLoading}
          refreshing={table.isRefreshing}
          emptyTitle="No parcels eligible for office pickup"
          toolbar={
            <FilterBar
              search={{
                value: table.searchInput,
                onChange: table.setSearchInput,
                placeholder: 'Search by tracking, booking, telephone, or receiver name',
                onSubmit: table.handleSearchSubmit,
              }}
            />
          }
        />
      </ParcelPaymentTabs>

      <UpdateShelfPickerDialog
        open={Boolean(dialog.selectedParcel)}
        parcel={dialog.selectedParcel}
        staffOptions={dialog.staffOptions}
        selectedStaffId={dialog.selectedStaffId}
        onStaffIdChange={dialog.setSelectedStaffId}
        isSaving={dialog.isSaving}
        onClose={() => dialog.setSelectedParcel(null)}
        onUpdate={async () => {
          try {
            await dialog.handleUpdateShelfPicker();
          } catch (error) {
            toast.error(
              getApplicationErrorMessage(error, '') || 'Failed to update shelf picker assignment',
            );
          }
        }}
      />

      <ParcelSecondReceiverDialog state={secondReceiver} />

      <EditIncomingTransitParcelDialog
        open={Boolean(edit.editingParcel)}
        onClose={() => edit.setEditingParcel(null)}
        editParcelDetails={edit.editParcelDetails}
        onEditParcelDetailsChange={edit.setEditParcelDetails}
        editReceiverName={edit.editReceiverName}
        onEditReceiverNameChange={edit.setEditReceiverName}
        editReceiverPhone={edit.editReceiverPhone}
        onEditReceiverPhoneChange={edit.setEditReceiverPhone}
        isSaving={edit.isSaving}
        onSave={edit.handleSaveEdit}
      />
    </ListPage>
  );
}
