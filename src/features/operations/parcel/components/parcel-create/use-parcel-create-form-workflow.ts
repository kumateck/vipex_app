import { useBookingRequest } from '@/shared/shipments/use-booking-request';
import type { CreateBookingWithParcelsInput } from '../../api/parcel.api';
import { isNonIndividualCustomerType } from '@/shared/customers/customer-types';
import { getErrorMessage as getApplicationErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { useListBranchOptionsQuery } from '@/features/branches/api/branches.api';
import { useAuthStore } from '@/stores/auth-store';
import { BranchType, PaymentMethod, PaymentResponsibility, UserType } from '@/db/schemas/enums';
import { useCreateBookingWithParcelsMutation } from '../../api/parcel.api';
import type { ParcelBookingFormValues, ReceiptSummary } from './parcel-form.types';
import { buildParcelCreateReceipt } from './build-parcel-create-receipt';
import {
  findParcelAmountError,
  plannedToBePaidCedis,
  readParcelAmounts,
} from './parcel-create-amounts';
import {
  createEmptyParcel,
  createInitialFormValues,
  isApiRejectionError,
} from './parcel-create-form.utils';
import { useParcelCreateCustomerResolver } from './use-parcel-create-customer-resolver';
import { useParcelCreatePrintPreference } from './use-parcel-create-print-preference';
import { useParcelCreateSenderPayment } from './use-parcel-create-sender-payment';
import { sanitizeNumber } from '@/lib/utils';

export function useParcelCreateFormWorkflow(nonIndividualSender = false) {
  const bookingRequest = useBookingRequest();
  const user = useAuthStore((state) => state.user);
  const companyId = user?.company?.id ?? null;
  const userBranchId = user?.branch?.id ?? '';
  const userBranchType = user?.branch?.type ?? null;
  const userId = user?.id ?? '';
  const isCashierUser =
    user?.userType === UserType.CASHIER ||
    (user?.cashierType !== null && user?.cashierType !== undefined);

  const [latestReceipt, setLatestReceipt] = useState<ReceiptSummary | null>(null);
  /** The "Print after submit" checkbox: ticked by default when printing is available. */
  const [printAfterSubmit, setPrintAfterSubmit] = useState(false);
  /** Whether the receipts card prints the latest booking automatically. */
  const [autoPrintLatest, setAutoPrintLatest] = useState(false);
  const [openParcels, setOpenParcels] = useState<Record<string, boolean>>({});
  /** Why the last save failed, shown above the form (the toast is unchanged). */
  const [serverError, setServerError] = useState<string | null>(null);
  const reportError = (message: string) => {
    toast.error(message);
    setServerError(message);
  };

  const { data: branchOptions = [] } = useListBranchOptionsQuery(
    { companyId },
    { skip: !companyId },
  );
  const destinationBranchOptions = branchOptions.filter(
    (branch) => branch.id !== userBranchId && branch.type !== BranchType.HEADOFFICE,
  );

  const { isCreatingCustomer, resolveCustomerId } = useParcelCreateCustomerResolver();
  const [createBookingWithParcels, { isLoading: isSubmitting }] =
    useCreateBookingWithParcelsMutation();

  const form = useForm<ParcelBookingFormValues>({
    defaultValues: createInitialFormValues(),
    mode: 'onSubmit',
  });

  const senderPayment = useParcelCreateSenderPayment({
    onPaidReceiptsReady: (receipt) => {
      setLatestReceipt(receipt);
      setAutoPrintLatest(true);
    },
  });

  const printPreference = useParcelCreatePrintPreference({
    form,
    setPrintAfterSubmit,
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: 'parcels',
  });

  const submitDisabled =
    userBranchType === BranchType.HEADOFFICE ||
    !companyId ||
    !userId ||
    isSubmitting ||
    isCreatingCustomer ||
    form.formState.isSubmitting;
  const isSaving = isSubmitting || isCreatingCustomer || form.formState.isSubmitting;

  const resetCreateForm = ({
    closePaymentDialog = true,
  }: { closePaymentDialog?: boolean } = {}) => {
    bookingRequest.reset();
    form.reset(createInitialFormValues());
    setOpenParcels({});
    setLatestReceipt(null);
    setAutoPrintLatest(false);
    if (closePaymentDialog) {
      senderPayment.closePaymentDialog();
    }
  };

  const onSubmit = async (values: ParcelBookingFormValues) => {
    setServerError(null);
    if (userBranchType === BranchType.HEADOFFICE) {
      reportError('Head office users cannot create parcel bookings');
      return;
    }

    if (!companyId || !userId || !userBranchId) {
      reportError('Authenticated user context is incomplete');
      return;
    }

    if (values.status == null) {
      reportError('Please select a parcel status');
      return;
    }

    if (values.parcels.some((parcel) => parcel.destinationBranchId === userBranchId)) {
      reportError('Destination branch cannot be your current branch');
      return;
    }

    const destinationBranchById = new Map(branchOptions.map((branch) => [branch.id, branch]));
    const hasHeadOfficeDestination = values.parcels.some((parcel) => {
      const destinationBranch = destinationBranchById.get(parcel.destinationBranchId);
      return destinationBranch?.type === BranchType.HEADOFFICE;
    });
    if (hasHeadOfficeDestination) {
      reportError('Head office cannot be selected as destination branch');
      return;
    }

    try {
      const sender = values.sender;
      if (
        nonIndividualSender &&
        (!sender.customerId || !isNonIndividualCustomerType(sender.customerType))
      ) {
        reportError('Select an eligible sender from Customer Management.');
        return;
      }
      const customerCache = new Map<string, string>();
      const [resolvedSenderId, receiverIds] = await Promise.all([
        resolveCustomerId({ ...sender, label: 'Sender' }, customerCache),
        Promise.all(
          values.parcels.map((parcel, index) =>
            resolveCustomerId(
              {
                customerId: parcel.receiver.customerId,
                fullname: parcel.receiver.fullname,
                telephone: parcel.receiver.telephone,
                telephone2: parcel.receiver.telephone2,
                label: `Recipient for parcel ${index + 1}`,
              },
              customerCache,
            ),
          ),
        ),
      ]);

      const amounts = readParcelAmounts(values);
      const amountError = findParcelAmountError(values, amounts);
      if (amountError) {
        reportError(amountError);
        return;
      }

      const status = sanitizeNumber(values.status);
      const booking: CreateBookingWithParcelsInput = {
        senderId: resolvedSenderId,
        nonIndividualSender: nonIndividualSender || undefined,
        status,
        parcels: values.parcels.map((parcel, index) => {
          const receiverId = receiverIds[index];
          if (!receiverId) throw new Error(`Recipient for parcel ${index + 1} is required`);
          return {
            destinationId: parcel.destinationBranchId,
            pickupLocationId: parcel.destinationLocationId || null,
            receiverId,
            status,
            parcelDetails: parcel.parcelDetails,
            parcelContent: parcel.parcelContent,
            method:
              parcel.paymentResponsibility === 'SENDER' && parcel.senderSettlementMode === 'CREDIT'
                ? PaymentMethod.CREDIT
                : PaymentMethod.CASH,
            parcelValueCedis: amounts[index]?.value,
            chargeCedis: amounts[index]?.charge,
            chargeAgentUserId: parcel.chargeAgentUserId || null,
            relatedStaffId: parcel.relatedStaffId || null,
            callSender: parcel.callSender,
            homeDeliveryRequested: parcel.homeDeliveryRequested,
            senderPaymentCedis: 0,
            plannedToBePaidCedis: plannedToBePaidCedis(
              parcel.paymentResponsibility,
              amounts[index]?.charge ?? 0,
              amounts[index]?.partial ?? 0,
            ),
            paymentResponsibility:
              parcel.paymentResponsibility === 'SENDER'
                ? PaymentResponsibility.SENDER
                : parcel.paymentResponsibility === 'RECEIVER'
                  ? PaymentResponsibility.RECIPIENT
                  : PaymentResponsibility.SPLIT,
          };
        }),
      };
      const response = await createBookingWithParcels(
        await bookingRequest.identify(booking, () => crypto.randomUUID()),
      ).unwrap();

      const receipt: ReceiptSummary = {
        ...buildParcelCreateReceipt({
          response,
          values,
          amounts,
          branchOptions,
          sourceBranchName: user?.branch?.name,
        }),
        senderId: resolvedSenderId,
      };
      // A cashier who can collect sender payments is always offered the chance to
      // complete payment now, regardless of whether they also want to print a receipt.
      // Parcels with nothing owed by the sender never reach this dialog — the backend
      // already creates those directly as PROCESSED, with no further step needed.
      const openedPaymentDialog = printPreference.canPrintAfterSubmit
        ? await senderPayment.openPaymentDialog(receipt)
        : false;
      const autoPrintReceipt = printAfterSubmit && printPreference.canPrintAfterSubmit;
      resetCreateForm({ closePaymentDialog: !openedPaymentDialog });
      if (!openedPaymentDialog) {
        setLatestReceipt(receipt);
        setAutoPrintLatest(autoPrintReceipt);
      }
      toast.success(
        isCashierUser
          ? 'Parcel transaction created successfully'
          : 'Booking saved and sent to Sender Cashier Payments',
      );
    } catch (error) {
      const message =
        getApplicationErrorMessage(error, '') || 'Failed to create parcel transaction';
      // The API layer already toasted these; show the reason on the page as well.
      if (isApiRejectionError(error)) {
        setServerError(message);
        return;
      }
      reportError(message);
    }
  };

  const handleCancel = () => {
    setServerError(null);
    resetCreateForm();
  };

  return {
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
    canPrintAfterSubmit: printPreference.canPrintAfterSubmit,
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
    clearServerError: () => setServerError(null),
  };
}
