import { ParcelBatchHandover } from '@/features/operations/parcel-batch-handover';
import { useState } from 'react';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatDateTime as sharedFormatDateTime } from '@/lib/dates';
import { ServerDataTable, serverListProps } from '@/shared/datatable';
import { FilterBar, ListPage } from '@/shared/layout';
import { PickupVerificationDialog } from './pickup-verification-dialog';
import { useWaitingPickupColumns } from './use-waiting-pickup-columns';
import { useWaitingPickupWorkflow } from './use-waiting-pickup-workflow';
import type { CardMode, HandoverTarget } from './waiting-pickup-types';
import type { ParcelSearchRow } from '../../api/parcel.api';
import { EditIncomingTransitParcelDialog } from '../parcel-in-transit/edit-incoming-transit-parcel-dialog';
import { SenderReturnsPanel } from '../../sender-returns';

const getRowId = (row: ParcelSearchRow) => row.id;

function formatDateTime(value: string | null | undefined) {
  if (!value) return '-';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '-' : sharedFormatDateTime(value);
}

/** Waiting for pickup (ERP list template). Verification, handover and edit dialogs are unchanged. */
export function ParcelWaitingPickupPage() {
  const [view, setView] = useState('pickup');
  const workflow = useWaitingPickupWorkflow();
  const { context, table, dialog, edit } = workflow;
  const { table: state } = table;
  const columns = useWaitingPickupColumns({
    page: state.page,
    pageSize: state.pageSize,
    isPickupQueueEnabled: context.isPickupQueueEnabled,
    isSaving: table.isSaving,
    onOpen: table.openParcelDialog,
    onEdit: table.openEditDialog,
    onRequestDelivery: table.handleRequestDelivery,
  });
  const searching = Boolean(table.request.search);
  const listProps = serverListProps(
    state,
    table.listQuery,
    'Parcels waiting for pickup could not be loaded.',
  );

  return (
    <ListPage
      title="Waiting for pickup"
      description={
        view === 'returns'
          ? 'Hand parcels with no amount due back to their original senders.'
          : context.isPickupQueueEnabled
            ? 'Sender-paid parcels awaiting office pickup and identity verification, in queue order.'
            : 'Search for a sender-paid parcel to process pickup at this branch.'
      }
    >
      <Tabs value={view} onValueChange={setView}>
        <TabsList aria-label="Pickup lists">
          <TabsTrigger value="pickup">Parcel Pickup</TabsTrigger>
          <TabsTrigger value="returns">Sender Returns</TabsTrigger>
        </TabsList>
      </Tabs>
      {view === 'returns' ? (
        <SenderReturnsPanel view="pickup" />
      ) : (
        <>
          {context.branchId ? (
            <ParcelBatchHandover key={context.branchId} workflow="office-pickup" />
          ) : null}
          <ServerDataTable
            label="Parcels waiting for pickup"
            tableId="parcel-waiting-pickup"
            columns={columns}
            getRowId={getRowId}
            columnToggle
            onRowOpen={table.openParcelDialog}
            sorting={table.queueOrder ? undefined : state.sorting}
            onSortingChange={table.queueOrder ? undefined : state.onSortingChange}
            emptyTitle={
              table.awaitingSearch
                ? 'Search for a parcel to start a pickup'
                : searching
                  ? 'No waiting parcels match this search'
                  : 'No parcels are waiting for pickup'
            }
            toolbar={
              <FilterBar
                search={{
                  value: state.search,
                  onChange: state.setSearch,
                  placeholder: 'Search by tracking, booking, telephone, or receiver name',
                  onSubmit: state.submitSearch,
                }}
                active={searching}
                onReset={() => state.setSearch('')}
              />
            }
            {...listProps}
            loading={table.awaitingSearch ? false : listProps.loading}
          />
        </>
      )}

      <PickupVerificationDialog
        key={dialog.selectedParcel?.id ?? 'closed'}
        open={Boolean(dialog.selectedParcel)}
        parcel={dialog.selectedParcel}
        onClose={dialog.closeParcelDialog}
        pickerStaffId={dialog.pickerStaffId}
        onPickerStaffIdChange={dialog.setPickerStaffId}
        staffOptions={dialog.staffOptions}
        staffLocationName={context.cashierLocationName}
        isPickupQueueEnabled={
          dialog.selectedParcel?.pickupQueueEnabled ?? context.isPickupQueueEnabled
        }
        isPickupOtpRequired={context.isPickupOtpRequired}
        hasPickupQueue={dialog.hasPickupQueue}
        parcelDetails={dialog.parcelDetails}
        formatDateTime={formatDateTime}
        mainCardMode={dialog.mainCardMode}
        onMainCardModeChange={(value) => dialog.setMainCardMode(value as CardMode)}
        mainExistingCardRecordId={dialog.mainExistingCardRecordId}
        onMainExistingCardRecordIdChange={dialog.setMainExistingCardRecordId}
        mainNewCardTypeId={dialog.mainNewCardTypeId}
        onMainNewCardTypeIdChange={dialog.setMainNewCardTypeId}
        mainNewCardNumber={dialog.mainNewCardNumber}
        onMainNewCardNumberChange={dialog.setMainNewCardNumber}
        mainReceiverCards={dialog.mainReceiverCards}
        handoverTarget={dialog.handoverTarget}
        onHandoverTargetChange={(value) => dialog.setHandoverTarget(value as HandoverTarget)}
        phoneSlot={dialog.phoneSlot}
        onPhoneSlotChange={dialog.setPhoneSlot}
        secondNewName={dialog.secondNewName}
        onSecondNewNameChange={dialog.setSecondNewName}
        secondNewPhone={dialog.secondNewPhone}
        onSecondNewPhoneChange={dialog.setSecondNewPhone}
        secondCardMode={dialog.secondCardMode}
        onSecondCardModeChange={(value) => dialog.setSecondCardMode(value as CardMode)}
        secondExistingCardRecordId={dialog.secondExistingCardRecordId}
        onSecondExistingCardRecordIdChange={dialog.setSecondExistingCardRecordId}
        secondNewCardTypeId={dialog.secondNewCardTypeId}
        onSecondNewCardTypeIdChange={dialog.setSecondNewCardTypeId}
        secondNewCardNumber={dialog.secondNewCardNumber}
        onSecondNewCardNumberChange={dialog.setSecondNewCardNumber}
        secondReceiverCards={dialog.secondReceiverCards}
        cardOptions={dialog.cardOptions}
        otp={dialog.otp}
        isSaving={dialog.isSaving}
        isLoading={dialog.isLoading}
        hasLoadError={dialog.hasLoadError}
        onRequestHomeDelivery={dialog.handleRequestHomeDelivery}
        onConfirmDelivered={dialog.handleConfirmDelivered}
      />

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
