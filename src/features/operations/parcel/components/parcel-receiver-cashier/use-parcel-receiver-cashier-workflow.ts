import { getErrorMessage as getApplicationErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useState } from 'react';
import type { ReceiverHandoverWatchKey } from '@/shared/shipments/receiver-cashier-signature';
import { toast } from 'sonner';
import { useGetBranchOperationsSettingsQuery } from '@/features/branches/api/branches.api';
import {
  useAddCustomerCardMutation,
  useResolveSecondReceiverMutation,
} from '@/features/customers/api';
import { ParcelStatus, PaymentMethod } from '@/db/schemas/enums';
import { PermissionKeys } from '@/shared/permissions/constants';
import { useAuthStore } from '@/stores/auth-store';
import {
  type ParcelSearchRow,
  useCollectReceiverAndDeliverMutation,
  useUpdateParcelMutation,
} from '../../api/parcel.api';
import { confirmReceiverDelivery } from './confirm-receiver-delivery';
import { useReceiverCashierDialogState } from './use-receiver-cashier-dialog-state';
import { useReceiverCashierEdit } from './use-receiver-cashier-edit';
import { useReceiverCashierInitialization } from './use-receiver-cashier-initialization';
import { useReceiverCashierResources } from './use-receiver-cashier-resources';
import { useReceiverOtpActions } from './use-receiver-otp-actions';
import { useReceiptDelivery } from '@/features/digital-receipts/hooks';
import { useReceiverCashierTable } from '../../hooks';
import { getDialogLoadState, getDialogResourceState } from '../../utils';

export function useParcelReceiverCashierWorkflow() {
  const user = useAuthStore((state) => state.user);
  const companyId = user?.company?.id ?? null;
  const branchId = user?.branch?.id ?? null;
  const cashierLocationId = user?.location?.id ?? user?.locationId ?? null;
  const cashierLocationName = user?.location?.name ?? user?.locationName ?? null;
  const canRequestStorageClearance = (user?.permissions ?? []).includes(
    PermissionKeys.CanRequestParcelStorageClearance,
  );
  const currentBranchQuery = useGetBranchOperationsSettingsQuery(branchId ?? '', {
    skip: !branchId,
  });
  const currentBranch = currentBranchQuery.data;
  const isPickupQueueEnabled = currentBranch?.usePickupQueue ?? false;
  const requireSignature = currentBranch?.requireReceiverCashierSignature === true;
  const isReceiverOtpRequired = currentBranch?.requireReceiverOtp ?? true;

  const receiverTable = useReceiverCashierTable({ companyId, branchId, isPickupQueueEnabled });
  const { query } = receiverTable;

  const dialog = useReceiverCashierDialogState();
  const selectedParcel = dialog.selectedParcel;
  const [pending, setPending] = useState<{
    branchId: string | null;
    key: ReceiverHandoverWatchKey;
  }>();
  const pendingHandover = pending?.branchId === branchId ? pending.key : undefined;
  const openPendingHandover = (key: ReceiverHandoverWatchKey) => setPending({ branchId, key });
  const closePendingHandover = () => setPending(undefined);

  const [addCustomerCard, { isLoading: isAddingCard }] = useAddCustomerCardMutation();
  const [resolveSecondReceiver, { isLoading: isCreatingCustomer }] =
    useResolveSecondReceiverMutation();
  const [collectReceiverAndDeliver, { isLoading: isCollectingPayment }] =
    useCollectReceiverAndDeliverMutation();
  const [updateParcel, { isLoading: isUpdatingParcel }] = useUpdateParcelMutation();
  const edit = useReceiverCashierEdit();
  const { handleRequestOtp, handleVerifyOtp } = useReceiverOtpActions({
    dialog,
  });

  const resources = useReceiverCashierResources({
    companyId,
    branchId,
    cashierLocationId,
    selectedParcel,
    query,
    isPickupQueueEnabled: selectedParcel?.pickupQueueEnabled ?? isPickupQueueEnabled,
  });
  const {
    cardOptions,
    staffOptions,
    branchOptions,
    listQuery,
    rows,
    parcelDetails,
    pickupLocation,
    mainReceiverCards,
    secondReceiverCards,
    receiverDuePsw,
    storageOutstandingPsw,
    blockingStorageClearance,
    hasPickupQueue,
    isDialogDataLoading,
    hasDialogLoadError,
  } = resources;
  const branchSettingsLoadState = getDialogLoadState([
    getDialogResourceState(currentBranchQuery, Boolean(selectedParcel && branchId)),
  ]);
  const isDialogLoading = isDialogDataLoading || branchSettingsLoadState.isLoading;
  const hasDialogError = hasDialogLoadError || branchSettingsLoadState.hasError;
  const isDialogInitialized = useReceiverCashierInitialization({
    selectedParcelId: selectedParcel?.id ?? null,
    parcelDetails,
    receiverDuePsw,
    storageOutstandingPsw,
    isLoading: isDialogLoading,
    hasError: hasDialogError,
    setPaymentAmount: dialog.setPaymentAmount,
    setStoragePaymentAmount: dialog.setStoragePaymentAmount,
    setWaiveStorageAmount: dialog.setWaiveStorageAmount,
    setPickerStaffId: dialog.setPickerStaffId,
  });

  const receiptDelivery = useReceiptDelivery(selectedParcel?.receiverId);

  const isSaving =
    isAddingCard || isCreatingCustomer || isCollectingPayment || isUpdatingParcel || edit.isSaving;

  const handleRequestDelivery = async (parcel: ParcelSearchRow) => {
    try {
      await updateParcel({ id: parcel.id, status: ParcelStatus.HOME_DELIVERY_REQUESTED }).unwrap();
      toast.success('Parcel moved to Home Delivery Requested');
      await listQuery.refetch();
    } catch (error) {
      toast.error(
        getApplicationErrorMessage(error, '') || 'Failed to move parcel to home delivery',
      );
    }
  };

  const handleConfirmDelivered = async (otpAuthorizationId?: string) => {
    if (!selectedParcel) return;

    const destinationBranchName =
      branchOptions.find((branch) => branch.id === selectedParcel.destinationId)?.name ??
      selectedParcel.destinationId;
    const destinationLocationName = pickupLocation?.name ?? selectedParcel.pickupLocationId ?? '-';

    const result = await confirmReceiverDelivery({
      selectedParcel,
      pickerStaffId: dialog.pickerStaffId,
      paymentAmount: dialog.paymentAmount,
      storagePaymentAmount: dialog.storagePaymentAmount,
      receiverDuePsw,
      storageOutstandingPsw,
      hasOpenStorageClearance: Boolean(blockingStorageClearance),
      canWaiveStorageAccrual: false,
      handoverTarget: dialog.handoverTarget,
      mainCardMode: dialog.mainCardMode,
      mainExistingCardRecordId: dialog.mainExistingCardRecordId,
      mainNewCardTypeId: dialog.mainNewCardTypeId,
      mainNewCardNumber: dialog.mainNewCardNumber,
      mainReceiverCards,
      secondCardMode: dialog.secondCardMode,
      secondExistingCardRecordId: dialog.secondExistingCardRecordId,
      secondNewCardTypeId: dialog.secondNewCardTypeId,
      secondNewCardNumber: dialog.secondNewCardNumber,
      secondNewName: dialog.secondNewName,
      secondNewPhone: dialog.secondNewPhone,
      secondReceiverCards,
      paymentMethod: dialog.paymentMethod,
      destinationBranchName,
      destinationLocationName,
      isReceiverOtpRequired,
      requestSignature: requireSignature,
      receiverOtpVerificationToken: dialog.otpVerificationToken,
      otpAuthorizationId,
      momoTransactionId: dialog.momoTransactionId || null,
      addCustomerCard: (args) => addCustomerCard(args).unwrap(),
      createCustomer: (args) => resolveSecondReceiver(args).unwrap(),
      collectReceiverAndDeliver: (args) => collectReceiverAndDeliver(args).unwrap(),
    });

    // A digital receipt only exists when the receiver actually paid something.
    if (result.awaitingSignature) {
      openPendingHandover({ parcelId: selectedParcel.id, handoverId: result.handoverId });
    } else {
      if (receiverDuePsw > 0 || storageOutstandingPsw > 0) {
        void receiptDelivery.deliver([selectedParcel.id], 'receiver_payment');
      }
      if (
        receiptDelivery.includesPhysical &&
        (selectedParcel.method !== PaymentMethod.CREDIT || storageOutstandingPsw > 0)
      ) {
        dialog.setLastPrintedReceipt(result.receipt);
      }
    }
    dialog.setSelectedParcel(null);
    void listQuery.refetch();
    return result.awaitingSignature;
  };

  return {
    context: {
      companyId,
      branchId,
      cashierLocationName,
      canWaiveStorageAccrual: false,
      canRequestStorageClearance,
      isPickupQueueEnabled,
      isReceiverOtpRequired,
      requireSignature,
    },
    table: {
      ...receiverTable,
      rows,
      listQuery,
      handleRequestDelivery,
      openParcelDialog: dialog.openParcelDialog,
      openEditDialog: (parcel: ParcelSearchRow) => {
        edit.openEditDialog(parcel, () => listQuery.refetch());
      },
      isSaving,
    },
    dialog: {
      ...dialog,
      pendingHandover,
      openPendingHandover,
      closePendingHandover,
      parcelDetails,
      hasPickupQueue,
      receiverDuePsw,
      storageOutstandingPsw,
      blockingStorageClearance,
      cardOptions,
      staffOptions,
      mainReceiverCards,
      secondReceiverCards,
      handleConfirmDelivered,
      receiptDelivery,
      handleRequestOtp,
      handleVerifyOtp,
      isSaving,
      isLoading:
        Boolean(selectedParcel) && !hasDialogError && (isDialogLoading || !isDialogInitialized),
      hasLoadError: hasDialogError,
    },
    edit: {
      ...edit,
      setEditingParcel: edit.setEditingParcel,
      setEditParcelDetails: edit.setEditParcelDetails,
      setEditReceiverName: edit.setEditReceiverName,
      setEditReceiverPhone: edit.setEditReceiverPhone,
    },
    receipt: {
      lastPrintedReceipt: dialog.lastPrintedReceipt,
      clearLastPrintedReceipt: () => dialog.setLastPrintedReceipt(null),
    },
  };
}
