import { ListPage } from '@/shared/layout';
import { ParcelReceiptActions } from '../parcel-receipt-actions';
import { ParcelSessionGuard } from '../parcel-session-guard';
import { CollectSenderPaymentDialog } from './collect-sender-payment-dialog';
import { DeleteSenderParcelDialog } from './delete-sender-parcel-dialog';
import { RequestReconciliationCaseDialog } from './request-reconciliation-case-dialog';
import { SenderPaymentsHeaderActions } from './sender-payments-header-actions';
import { SenderPaymentsTable } from './sender-payments-table';
import { useSenderPaymentsWorkflow } from './use-sender-payments-workflow';

export function ParcelSenderPaymentsPage() {
  const {
    table,
    canDeleteParcel,
    canRequestReconciliation,
    data,
    isLoading,
    isRefreshing,
    error,
    refresh,
    selectedParcel,
    closeCollectPayment,
    amount,
    setAmount,
    paymentMethod,
    setPaymentMethod,
    mtnPaymentFlow,
    setMtnPaymentFlow,
    momoTransactionId,
    setMomoTransactionId,
    isSubmitting,
    handleCollectPayment,
    deleteTargetParcel,
    deleteReason,
    setDeleteReason,
    isDeletingParcel,
    closeDeleteParcel,
    handleDeleteParcel,
    reconTargetParcel,
    reconCaseType,
    reconActionType,
    reconLinkedParcelId,
    reconEvidenceUrl,
    reconEvidenceFiles,
    reconNotes,
    isRequestingReconciliation,
    isUploadingEvidence,
    handleReconciliationCaseTypeChange,
    setReconActionType,
    setReconLinkedParcelId,
    setReconEvidenceUrl,
    setReconEvidenceFiles,
    setReconNotes,
    closeReconciliationCase,
    handleRequestReconciliation,
    openCollectPayment,
    openDeleteParcel,
    openReconciliationCase,
    pickupLocationName,
    lastPrintedReceipt,
    clearLastPrintedReceipt,
    receiptDelivery,
    printReceipt,
    setPrintReceipt,
    printSticker,
    setPrintSticker,
    lastPrintSelection,
  } = useSenderPaymentsWorkflow();

  return (
    <ListPage
      title="Sender Cashier Payments"
      description="Parcels created at your branch and ready for sender payment collection."
      actions={
        <SenderPaymentsHeaderActions isRefreshing={isRefreshing} onRefresh={() => void refresh()} />
      }
    >
      <ParcelSessionGuard>
        <SenderPaymentsTable
          table={table}
          listQuery={{ data, isLoading, isFetching: isRefreshing, error, refetch: refresh }}
          canDeleteParcel={canDeleteParcel}
          canRequestReconciliation={canRequestReconciliation}
          onOpenCollectPayment={openCollectPayment}
          onOpenDeleteParcel={openDeleteParcel}
          onOpenReconciliationCase={openReconciliationCase}
        />

        <CollectSenderPaymentDialog
          parcel={selectedParcel}
          pickupLocationName={pickupLocationName}
          amount={amount}
          onAmountChange={setAmount}
          paymentMethod={paymentMethod}
          onPaymentMethodChange={setPaymentMethod}
          mtnPaymentFlow={mtnPaymentFlow}
          onMtnPaymentFlowChange={setMtnPaymentFlow}
          momoTransactionId={momoTransactionId}
          onMomoConfirmed={setMomoTransactionId}
          isSubmitting={isSubmitting}
          receiptDelivery={receiptDelivery}
          printReceipt={printReceipt}
          onPrintReceiptChange={setPrintReceipt}
          printSticker={printSticker}
          onPrintStickerChange={setPrintSticker}
          onClose={closeCollectPayment}
          onSubmit={handleCollectPayment}
        />

        <DeleteSenderParcelDialog
          parcel={deleteTargetParcel}
          reason={deleteReason}
          onReasonChange={setDeleteReason}
          isDeleting={isDeletingParcel}
          onClose={closeDeleteParcel}
          onConfirm={handleDeleteParcel}
        />

        <RequestReconciliationCaseDialog
          parcel={reconTargetParcel}
          caseType={reconCaseType}
          actionType={reconActionType}
          linkedParcelId={reconLinkedParcelId}
          evidenceUrl={reconEvidenceUrl}
          evidenceFiles={reconEvidenceFiles}
          notes={reconNotes}
          isSubmitting={isRequestingReconciliation}
          isUploadingEvidence={isUploadingEvidence}
          onCaseTypeChange={handleReconciliationCaseTypeChange}
          onActionTypeChange={setReconActionType}
          onLinkedParcelIdChange={setReconLinkedParcelId}
          onEvidenceUrlChange={setReconEvidenceUrl}
          onEvidenceFilesChange={setReconEvidenceFiles}
          onNotesChange={setReconNotes}
          onClose={closeReconciliationCase}
          onSubmit={handleRequestReconciliation}
        />

        {lastPrintedReceipt ? (
          <ParcelReceiptActions
            data={lastPrintedReceipt}
            autoPrint
            autoPrintSelection={lastPrintSelection}
            mode="sender-payment"
            onAutoPrintComplete={clearLastPrintedReceipt}
          />
        ) : null}
      </ParcelSessionGuard>
    </ListPage>
  );
}
