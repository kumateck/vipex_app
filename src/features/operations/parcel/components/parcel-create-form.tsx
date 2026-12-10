import { useWatch } from 'react-hook-form';
import { isNonIndividualCustomerType } from '@/shared/customers/customer-types';
import { NonIndividualSenderField } from './parcel-create-other/sender';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import { Spinner } from '@/components/ui/spinner';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { BranchType } from '@/db/schemas/enums';
import { FormErrorBanner, UnsavedChangesPrompt } from '@/shared/forms';
import { FormPage, FormSection } from '@/shared/layout';
import {
  CustomerLookupSection,
  ExistingCustomerEditAction,
  ParcelCard,
  ParcelCreateSenderPaymentDialog,
  ParcelReceipts,
  useParcelCreateFormWorkflow,
} from './parcel-create';
import { useParcelDraft } from './parcel-create/use-parcel-draft';

export function ParcelCreateForm({
  nonIndividualSender = false,
}: {
  nonIndividualSender?: boolean;
}) {
  const {
    form,
    fields,
    append,
    remove,
    openParcels,
    setOpenParcels,
    latestReceipt,
    printAfterSubmit,
    setPrintAfterSubmit,
    autoPrintLatest,
    canPrintAfterSubmit,
    senderPayment,
    destinationBranchOptions,
    userBranchType,
    companyId,
    isSaving,
    submitDisabled,
    onSubmit,
    handleCancel,
    createEmptyParcel,
    serverError,
    clearServerError,
  } = useParcelCreateFormWorkflow(nonIndividualSender);
  const [senderId, senderType] = useWatch({
    control: form.control,
    name: ['sender.customerId', 'sender.customerType'],
    disabled: !nonIndividualSender,
  });
  const senderRequired =
    nonIndividualSender && (!senderId || !isNonIndividualCustomerType(senderType));
  const hasParcelDraft = useParcelDraft(form.control);

  return (
    <>
      <Form {...form}>
        <FormPage
          title={nonIndividualSender ? 'Other Customer Booking' : 'Create parcel booking'}
          description={
            nonIndividualSender
              ? 'Book parcels for Business, Family, Friends, Director, or Staff senders.'
              : 'Sender, then one card per parcel: destination, recipient, contents and charge. All parcels are saved under one booking.'
          }
          width="wide"
          onSubmit={form.handleSubmit(onSubmit)}
          footerNote={
            canPrintAfterSubmit
              ? 'You will be asked to collect any sender payment as part of saving.'
              : 'Sender payments are collected later from the Sender Payments page.'
          }
          footerActions={
            <>
              <div className="flex items-center gap-2 rounded-md border border-border/70 px-3 py-1.5">
                <Checkbox
                  id="print-parcel-receipt-on-submit"
                  checked={printAfterSubmit}
                  disabled={!canPrintAfterSubmit}
                  onCheckedChange={(checked) => setPrintAfterSubmit(Boolean(checked))}
                />
                <Label
                  htmlFor="print-parcel-receipt-on-submit"
                  className="cursor-pointer text-sm font-normal"
                >
                  Print after submit
                </Label>
              </div>
              <Button type="button" variant="outline" onClick={handleCancel} disabled={isSaving}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitDisabled || senderRequired} className="gap-2">
                {isSaving ? <Spinner /> : null}
                {isSaving ? 'Saving...' : 'Save Booking'}
              </Button>
            </>
          }
        >
          <FormErrorBanner message={serverError} onDismiss={clearServerError} />
          {userBranchType === BranchType.HEADOFFICE ? (
            <p role="alert" className="text-destructive text-sm">
              Parcel creation is disabled for head office branches.
            </p>
          ) : null}
          <FormSection
            title="Sender"
            description="Search by phone to reuse existing customer records."
            columns={1}
            actions={
              <ExistingCustomerEditAction
                label="Sender"
                phoneName="sender.telephone"
                customerIdName="sender.customerId"
                fullnameName="sender.fullname"
                secondaryPhoneName="sender.telephone2"
              />
            }
          >
            {nonIndividualSender ? (
              <NonIndividualSenderField />
            ) : (
              <CustomerLookupSection
                label="Sender"
                phoneName="sender.telephone"
                secondaryPhoneName="sender.telephone2"
                customerIdName="sender.customerId"
                fullnameName="sender.fullname"
                helperText="Lookup starts after 1 second when exactly 10 digits are entered."
                layout="split"
              />
            )}
          </FormSection>
          <FormSection
            title="Parcels"
            description="Each parcel can have its own recipient, destination branch, and pickup location."
            columns={1}
            actions={
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  append(createEmptyParcel());
                  setOpenParcels((prev) =>
                    Object.fromEntries(Object.entries(prev).map(([key]) => [key, false])),
                  );
                }}
              >
                <Plus className="h-4 w-4" />
                Add Parcel
              </Button>
            }
          >
            {fields.map((field, index) => (
              <ParcelCard
                key={field.id}
                index={index}
                canRemove={fields.length > 1}
                onRemove={() => {
                  remove(index);
                  setOpenParcels((prev) => {
                    const copy = { ...prev };
                    delete copy[field.id];
                    return copy;
                  });
                }}
                companyId={companyId}
                branchOptions={destinationBranchOptions}
                isOpen={openParcels[field.id] ?? index === fields.length - 1}
                onOpenChange={(open) =>
                  setOpenParcels((prev) => ({
                    ...prev,
                    [field.id]: open,
                  }))
                }
              />
            ))}
          </FormSection>
        </FormPage>
        <UnsavedChangesPrompt control={form.control} enabled={hasParcelDraft} />
      </Form>

      <div className="mx-auto w-full max-w-6xl px-page pb-page">
        <ParcelReceipts receipt={latestReceipt} autoPrint={autoPrintLatest} />
      </div>
      <ParcelCreateSenderPaymentDialog
        parcels={senderPayment.pendingParcels}
        paymentMethod={senderPayment.paymentMethod}
        onPaymentMethodChange={senderPayment.setPaymentMethod}
        momoTransactionId={senderPayment.momoTransactionId}
        onMomoConfirmed={senderPayment.setMomoTransactionId}
        isSubmitting={senderPayment.isSubmittingPayment}
        onClose={senderPayment.closePaymentDialog}
        onSubmit={senderPayment.handlePayAndPrint}
      />
    </>
  );
}
