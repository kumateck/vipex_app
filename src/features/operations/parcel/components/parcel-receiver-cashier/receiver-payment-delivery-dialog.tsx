import { getErrorMessage as getApplicationErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { skipToken } from '@reduxjs/toolkit/query';
import { OtpApprovalStatus, useParcelOtpAuthorizationQuery } from '../receiver-otp-exception';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select-searchable';
import { PaymentMethod } from '@/db/schemas/enums';
import { ReceiverHandoverDialogContent } from './dialogs';
import { ReceiverOtpSection } from './receiver-otp-section';
import { ReceiptDeliveryPicker } from '@/features/digital-receipts';
import { ReceiverPaymentSecondarySections } from './receiver-payment-secondary-sections';
import { ReceiverPaymentPrimarySections } from './receiver-payment-primary-sections';
import { ReceiverPaymentDialogSkeleton } from './receiver-payment-dialog-skeleton';
import type { useParcelReceiverCashierWorkflow } from './use-parcel-receiver-cashier-workflow';

type WorkflowContext = ReturnType<typeof useParcelReceiverCashierWorkflow>['context'];
type WorkflowDialog = ReturnType<typeof useParcelReceiverCashierWorkflow>['dialog'];

type ReceiverPaymentDeliveryDialogProps = {
  context: WorkflowContext;
  dialog: WorkflowDialog;
};

export function ReceiverPaymentDeliveryDialog({
  context,
  dialog,
}: ReceiverPaymentDeliveryDialogProps) {
  const parcel = dialog.selectedParcel;
  const pending = dialog.pendingHandover;
  const hasCollection = dialog.receiverDuePsw > 0 || dialog.storageOutstandingPsw > 0;
  const checkApproval = Boolean(
    parcel && !pending && context.isReceiverOtpRequired && !dialog.otpVerified,
  );
  const approvalQuery = useParcelOtpAuthorizationQuery(
    checkApproval && parcel
      ? { id: parcel.id, workflow: 'receiver_cashier', handoverTarget: dialog.handoverTarget }
      : skipToken,
    { refetchOnMountOrArgChange: true },
  );
  const approval =
    approvalQuery.isError || approvalQuery.isFetching
      ? null
      : (approvalQuery.currentData?.approval ?? null);

  return (
    <Dialog
      open={Boolean(parcel || pending)}
      onOpenChange={(open) => {
        if (!open && !pending && !dialog.isSaving) dialog.setSelectedParcel(null);
      }}
    >
      <DialogContent
        className={
          pending
            ? undefined
            : 'w-[calc(100vw-2rem)] max-w-7xl sm:max-w-7xl max-h-[90vh] overflow-y-auto'
        }
        showCloseButton={!pending}
        onEscapeKeyDown={pending ? (event) => event.preventDefault() : undefined}
        onPointerDownOutside={pending ? (event) => event.preventDefault() : undefined}
      >
        {pending ? (
          <ReceiverHandoverDialogContent
            key={pending.handoverId ?? pending.parcelId}
            pending={pending}
            onClose={dialog.closePendingHandover}
          />
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Receiver Payment + Pickup Verification</DialogTitle>
            </DialogHeader>
            {parcel && dialog.isLoading ? <ReceiverPaymentDialogSkeleton /> : null}
            {parcel && dialog.hasLoadError ? (
              <div
                className="rounded-md border border-destructive/40 bg-destructive/10 p-4 text-sm"
                role="alert"
              >
                <p className="font-medium">Unable to load receiver payment details</p>
                <p className="text-muted-foreground">Close this dialog and try opening it again.</p>
              </div>
            ) : null}
            {parcel && !dialog.isLoading && !dialog.hasLoadError ? (
              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-4">
                  <ReceiverPaymentPrimarySections
                    context={context}
                    dialog={dialog}
                    parcel={parcel}
                  />
                </div>

                <div className="space-y-4">
                  <div className="space-y-2 rounded-md border p-3">
                    <Label>Main Receiver ID Card (optional)</Label>
                    <Select
                      value={dialog.mainCardMode}
                      onValueChange={(value) =>
                        dialog.setMainCardMode(value as 'none' | 'existing' | 'new')
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">No card</SelectItem>
                        <SelectItem
                          value="existing"
                          disabled={dialog.mainReceiverCards.length === 0}
                        >
                          Use existing card
                        </SelectItem>
                        <SelectItem value="new">Add new card</SelectItem>
                      </SelectContent>
                    </Select>
                    {dialog.mainCardMode === 'existing' ? (
                      <Select
                        value={dialog.mainExistingCardRecordId}
                        onValueChange={dialog.setMainExistingCardRecordId}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select existing card" />
                        </SelectTrigger>
                        <SelectContent>
                          {dialog.mainReceiverCards.map((card) => (
                            <SelectItem key={card.id} value={card.id}>
                              {card.cardName} - {card.cardNumber}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : dialog.mainCardMode === 'new' ? (
                      <div className="grid gap-2">
                        <Select
                          value={dialog.mainNewCardTypeId}
                          onValueChange={dialog.setMainNewCardTypeId}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select card type" />
                          </SelectTrigger>
                          <SelectContent>
                            {dialog.cardOptions.map((option) => (
                              <SelectItem key={option.id} value={option.id}>
                                {option.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <Input
                          value={dialog.mainNewCardNumber}
                          onChange={(event) => dialog.setMainNewCardNumber(event.target.value)}
                          placeholder="Card number"
                        />
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        No ID card will be recorded for this handover.
                      </p>
                    )}
                  </div>

                  <ReceiverPaymentSecondarySections context={context} dialog={dialog} />

                  {context.isReceiverOtpRequired ? (
                    <ReceiverOtpSection dialog={dialog} />
                  ) : (
                    <div className="rounded-md border border-status-warning/40 bg-status-warning-surface p-3 text-sm">
                      <p className="font-medium">Receiver OTP is disabled for this branch</p>
                      <p className="text-muted-foreground">
                        Continue without OTP only when processing an approved legacy record.
                      </p>
                    </div>
                  )}

                  {checkApproval ? (
                    <OtpApprovalStatus
                      approval={approval}
                      onCheck={approvalQuery.refetch}
                      checking={approvalQuery.isFetching}
                      error={approvalQuery.isError}
                      disabled={dialog.isSaving}
                    />
                  ) : null}
                  {!context.requireSignature &&
                  (dialog.receiverDuePsw > 0 || dialog.storageOutstandingPsw > 0) ? (
                    <ReceiptDeliveryPicker
                      delivery={dialog.receiptDelivery}
                      disabled={dialog.isSaving}
                    />
                  ) : null}
                </div>
              </div>
            ) : null}
            <DialogFooter>
              <Button
                variant="outline"
                type="button"
                onClick={() => dialog.setSelectedParcel(null)}
                disabled={dialog.isSaving}
              >
                Cancel
              </Button>
              <Button
                onClick={async () => {
                  try {
                    const awaitingSignature = await dialog.handleConfirmDelivered(approval?.id);
                    if (awaitingSignature === undefined) return;
                    toast.success(
                      awaitingSignature
                        ? hasCollection
                          ? 'Signature requested. Payment will be recorded when receipt is confirmed.'
                          : 'Signature requested.'
                        : hasCollection
                          ? 'Payment received and parcel marked as delivered.'
                          : 'Parcel marked as delivered.',
                    );
                  } catch (error) {
                    toast.error(
                      getApplicationErrorMessage(error, '') || 'Failed to confirm delivery',
                    );
                  }
                }}
                disabled={
                  dialog.isLoading ||
                  dialog.hasLoadError ||
                  dialog.isSaving ||
                  Boolean(dialog.blockingStorageClearance) ||
                  (context.isReceiverOtpRequired && !dialog.otpVerified && !approval) ||
                  (dialog.paymentMethod === String(PaymentMethod.MTN) &&
                    !dialog.momoTransactionId) ||
                  ((dialog.selectedParcel?.pickupQueueEnabled ?? context.isPickupQueueEnabled) &&
                    !dialog.hasPickupQueue)
                }
              >
                {dialog.isLoading
                  ? 'Loading...'
                  : dialog.isSaving
                    ? 'Processing...'
                    : approval
                      ? 'Continue with Admin Approval'
                      : context.requireSignature
                        ? 'Request Signature'
                        : hasCollection
                          ? 'Receive Payment + Deliver'
                          : 'Confirm Delivery'}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
