import { Button } from '@/components/ui/button';
import { ListPage } from '@/shared/layout';
import { ParcelPaymentTabs } from '../parcel-payment-tabs';
import { ParcelReceiptActions } from '../parcel-receipt-actions';
import { PaymentStatusLegend } from '../parcel-processed-consignment/payment-status-legend';
import { ConfirmMarkArrivedDialog } from './confirm-mark-arrived-dialog';
import { ConfirmBulkArrivalDialog } from './confirm-bulk-arrival-dialog';
import { EditIncomingTransitParcelDialog } from './edit-incoming-transit-parcel-dialog';
import { LogDiscrepancyDialog } from './log-discrepancy-dialog';
import { ParcelDetailsDialog } from '@/features/operations/parcel-details';
import { IncomingTransitFilters } from './incoming-transit-filters';
import { useParcelTransitWorkflow, type InTransitView } from './use-parcel-transit-workflow';
import { ParcelInTransitTable } from './parcel-in-transit-table';

/** In transit, sending or receiving branch (ERP list template). */
export function ParcelInTransit({ view }: { view: InTransitView }) {
  const workflow = useParcelTransitWorkflow(view);
  const {
    title,
    description,
    batchArrival,
    setDiscrepancyParcel,
    setDiscrepancyDialogOpen,
    setMissingTrackingCode,
    setMissingBookingCode,
    setDiscrepancyNotes,
    branchOptions,
    setIncomingFilters,
    selectedParcelId,
    setSelectedParcelId,
    arrivalConfirmationParcel,
    isUpdatingStatus,
    setArrivalConfirmationParcel,
    handleConfirmMarkAsArrived,
    discrepancyDialogOpen,
    discrepancyParcel,
    missingTrackingCode,
    missingBookingCode,
    discrepancyNotes,
    isLoggingDiscrepancy,
    handleLogDiscrepancy,
    outgoingPrint,
    edit,
  } = workflow;
  const {
    editingParcel,
    setEditingParcel,
    editParcelDetails,
    setEditParcelDetails,
    editReceiverName,
    setEditReceiverName,
    editReceiverPhone,
    setEditReceiverPhone,
  } = edit;
  return (
    <ListPage
      title={title}
      description={description}
      actions={
        <>
          <PaymentStatusLegend />
          {view === 'incoming' ? (
            <>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setDiscrepancyParcel(null);
                  setDiscrepancyDialogOpen(true);
                  setMissingTrackingCode('');
                  setMissingBookingCode('');
                  setDiscrepancyNotes('');
                }}
              >
                Log Missing Physical Parcel
              </Button>
              <Button
                type="button"
                onClick={() => batchArrival.setIsConfirmationOpen(true)}
                disabled={batchArrival.selectedCount === 0 || batchArrival.isLoading}
              >
                Mark Arrived ({batchArrival.selectedCount})
              </Button>
            </>
          ) : null}
        </>
      }
      aboveTable={
        view === 'incoming' ? (
          <IncomingTransitFilters
            branches={branchOptions}
            onApply={(filters) => {
              batchArrival.clearSelection();
              setIncomingFilters(filters);
            }}
          />
        ) : null
      }
    >
      {view === 'incoming' ? (
        <ParcelPaymentTabs senderPaid={workflow.senderPaid} onChange={workflow.changePaymentTab}>
          <ParcelInTransitTable workflow={workflow} />
        </ParcelPaymentTabs>
      ) : (
        <ParcelInTransitTable workflow={workflow} />
      )}

      <ParcelDetailsDialog parcelId={selectedParcelId} onClose={() => setSelectedParcelId(null)} />

      <ConfirmMarkArrivedDialog
        key={arrivalConfirmationParcel?.id}
        parcel={arrivalConfirmationParcel}
        isConfirming={isUpdatingStatus}
        onCancel={() => setArrivalConfirmationParcel(null)}
        onConfirm={handleConfirmMarkAsArrived}
      />

      <ConfirmBulkArrivalDialog
        key={String(batchArrival.isConfirmationOpen)}
        open={view === 'incoming' && batchArrival.isConfirmationOpen}
        parcels={batchArrival.selectedParcels}
        isConfirming={batchArrival.isLoading}
        onOpenChange={batchArrival.setIsConfirmationOpen}
        onConfirm={batchArrival.confirmArrival}
      />

      <LogDiscrepancyDialog
        open={view === 'incoming' && discrepancyDialogOpen}
        onOpenChange={(open) => {
          setDiscrepancyDialogOpen(open);
          if (open) return;
          setDiscrepancyParcel(null);
          setMissingTrackingCode('');
          setMissingBookingCode('');
          setDiscrepancyNotes('');
        }}
        discrepancyParcel={discrepancyParcel}
        missingTrackingCode={missingTrackingCode}
        onMissingTrackingCodeChange={setMissingTrackingCode}
        missingBookingCode={missingBookingCode}
        onMissingBookingCodeChange={setMissingBookingCode}
        discrepancyNotes={discrepancyNotes}
        onDiscrepancyNotesChange={setDiscrepancyNotes}
        isLoggingDiscrepancy={isLoggingDiscrepancy}
        onCancel={() => {
          setDiscrepancyParcel(null);
          setDiscrepancyDialogOpen(false);
          setMissingTrackingCode('');
          setMissingBookingCode('');
          setDiscrepancyNotes('');
        }}
        onSave={handleLogDiscrepancy}
      />

      <EditIncomingTransitParcelDialog
        open={Boolean(editingParcel)}
        onClose={() => setEditingParcel(null)}
        editParcelDetails={editParcelDetails}
        onEditParcelDetailsChange={setEditParcelDetails}
        editReceiverName={editReceiverName}
        onEditReceiverNameChange={setEditReceiverName}
        editReceiverPhone={editReceiverPhone}
        onEditReceiverPhoneChange={setEditReceiverPhone}
        isSaving={edit.isSaving}
        onSave={edit.handleSaveEdit}
      />

      {outgoingPrint.printData ? (
        <ParcelReceiptActions
          data={outgoingPrint.printData}
          autoPrint
          autoPrintSelection={outgoingPrint.selection}
          stickerCopies={outgoingPrint.stickerCopies}
          mode="reprint"
          onAutoPrintComplete={outgoingPrint.clear}
        />
      ) : null}
    </ListPage>
  );
}
