import { ListPage } from '@/shared/layout';
import { useReceiverReceiptReprint } from '../../hooks';
import { SenderReturnsPanel } from '../../sender-returns';
import { useCallback } from 'react';
import { ParcelReceiptActions } from '../parcel-receipt-actions';
import { ParcelSessionGuard } from '../parcel-session-guard';
import { ReceiverCashierTabs } from './receiver-cashier-tabs';
import { receiverCashierDescription } from './receiver-cashier-description';
import { ReceiverCashierLegend } from './receiver-cashier-legend';
import { ReceiverCashierListPanel } from './receiver-cashier-list-panel';
import { ReceiverPaymentDeliveryDialog } from './receiver-payment-delivery-dialog';
import { useParcelReceiverCashierColumns } from './use-parcel-receiver-cashier-columns';
import { useParcelReceiverCashierWorkflow } from './use-parcel-receiver-cashier-workflow';
import { useReceiverCashierView } from './use-receiver-cashier-view';
import { EditIncomingTransitParcelDialog } from '../parcel-in-transit/edit-incoming-transit-parcel-dialog';
import { DEFAULT_PAGE_SIZE } from '@/shared/datatable';

export function ParcelReceiverCashier() {
  const workflow = useParcelReceiverCashierWorkflow();
  const { context, table, dialog, receipt, edit } = workflow;
  const reprint = useReceiverReceiptReprint();
  const { view, senderReturnSearch, changeView } = useReceiverCashierView(table.setStatus);
  const showAwaiting = useCallback(() => changeView('awaiting'), [changeView]);

  const columns = useParcelReceiverCashierColumns({
    isPickupQueueEnabled: context.isPickupQueueEnabled,
    isSaving: table.isSaving || reprint.isLoading,
    onReprintReceipt: reprint.print,
    page: table.query.page ?? 1,
    pageSize: table.query.pageSize ?? DEFAULT_PAGE_SIZE,
    onOpenParcelDialog: table.openParcelDialog,
    onEdit: table.openEditDialog,
    onRequestDelivery: (parcel) => void table.handleRequestDelivery(parcel),
  });

  return (
    <ListPage
      title="Receiver Cashier"
      description={receiverCashierDescription({
        view,
        isDelivered: table.isDelivered,
        isPickupQueueEnabled: context.isPickupQueueEnabled,
      })}
      actions={<ReceiverCashierLegend />}
    >
      <ParcelSessionGuard>
        <ReceiverCashierTabs value={view} onChange={changeView} />
        {view === 'returns' || view === 'return-receipts' ? (
          <SenderReturnsPanel
            key={`${view}:${senderReturnSearch}`}
            view={view === 'returns' ? 'cashier' : 'cashier-history'}
            initialSearch={senderReturnSearch}
          />
        ) : (
          <ReceiverCashierListPanel
            view={view}
            workflow={workflow}
            columns={columns}
            onShowAwaiting={showAwaiting}
          />
        )}

        <ReceiverPaymentDeliveryDialog
          key={dialog.selectedParcel?.id ?? 'closed'}
          context={context}
          dialog={dialog}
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

        {reprint.printData ? (
          <ParcelReceiptActions
            key={`reprint-${reprint.printData.trackingCode}`}
            data={reprint.printData}
            autoPrint
            autoPrintSelection="invoice"
            mode="reprint"
            onAutoPrintComplete={reprint.clear}
          />
        ) : null}

        {receipt.lastPrintedReceipt ? (
          <ParcelReceiptActions
            data={receipt.lastPrintedReceipt}
            autoPrint
            autoPrintSelection="invoice"
            mode="receiver-payment"
            onAutoPrintComplete={receipt.clearLastPrintedReceipt}
          />
        ) : null}
      </ParcelSessionGuard>
    </ListPage>
  );
}
