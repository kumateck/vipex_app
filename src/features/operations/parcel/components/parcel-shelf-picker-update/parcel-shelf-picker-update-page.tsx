import { getErrorMessage as getApplicationErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import ScrollableWrapper from '@/components/ui/scroll-wrapper';
import { DataTable } from '@/components/datatable';
import { ParcelPaymentTabs } from '../parcel-payment-tabs';
import { ParcelStatus } from '@/db/schemas/enums';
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
    <div className="w-full p-4 space-y-4">
      <ScrollableWrapper>
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <CardTitle>Shelf Picker Update</CardTitle>
                <CardDescription>
                  Update shelf picker staff assignments for parcels awaiting pickup, including both
                  paid and to-be-paid parcels.
                </CardDescription>
              </div>
              <PaymentStatusLegend />
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <form
              className="flex items-center gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                table.handleSearchSubmit();
              }}
            >
              <Input
                value={table.searchInput}
                onChange={(event) => table.setSearchInput(event.target.value)}
                placeholder="Search by tracking, booking, telephone, or receiver name"
              />
              <Button type="submit">Search</Button>
            </form>

            <ParcelPaymentTabs senderPaid={table.senderPaid} onChange={table.changePaymentTab}>
              <DataTable
                mode="server"
                data={table.rows}
                columns={columns}
                getRowId={getParcelRowId}
                meta={table.meta}
                loading={table.isLoading}
                showSearch={false}
                serverFilters={{
                  companyId: context.companyId,
                  destinationId: context.branchId,
                  status: ParcelStatus.AWAITING_PICKUP,
                }}
                onRequestChange={table.onRequestChange}
              />
            </ParcelPaymentTabs>
          </CardContent>
        </Card>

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
      </ScrollableWrapper>
    </div>
  );
}
