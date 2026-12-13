import { useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { useHasPermission } from '@/components/permissions/permission-guard';
import { SelfServiceDraftStatus } from '@/db/schemas/enums';
import { getErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { sanitizeString } from '@/lib/utils';
import type { ParcelBookingFormValues } from '@/features/operations/parcel/components/parcel-create';
import type { ReceiptPrintData } from '@/features/operations/parcel/components/parcel-sticker-actions';
import { PermissionKeys } from '@/shared/permissions/constants';
import { useAuthStore } from '@/stores/auth-store';
import {
  type CompleteSelfServiceDraftInput,
  useCompleteSelfServiceDraftMutation,
  useGetSelfServiceDraftQuery,
  useUnclaimSelfServiceDraftMutation,
} from '../api/self-service-agent.api';
import { useSelfServiceDraftCompleteForm } from './use-self-service-draft-complete-form';
import { buildSelfServiceCompletionReceipt } from '../utils';
import { getRequiredPickupLocationError } from '@/shared/shipments/pickup-location';

export function useSelfServiceDraftCompleteWorkflow() {
  const [isCustomerEditorOpen, setIsCustomerEditorOpen] = useState(false);
  const [receipt, setReceipt] = useState<ReceiptPrintData | null>(null);
  const { id = '' } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const userId = useAuthStore((state) => state.user?.id);
  const canComplete = useHasPermission(PermissionKeys.CanCompleteSelfServiceBookings);
  const {
    currentData: draft,
    isFetching,
    isError,
  } = useGetSelfServiceDraftQuery(id, {
    skip: !id,
    refetchOnMountOrArgChange: true,
  });
  const [completeDraft, { isLoading: isSubmitting }] = useCompleteSelfServiceDraftMutation();
  const [unclaimDraft, { isLoading: isUnclaiming }] = useUnclaimSelfServiceDraftMutation();
  const isMutating = useRef(false);
  const ownsClaim = canComplete && Boolean(userId) && draft?.claimedBy === userId;
  const canUnclaim = ownsClaim && draft?.status === SelfServiceDraftStatus.CLAIMED;
  // A completed draft still supports an identical retry by the original completing officer.
  const canSubmit = canUnclaim || (ownsClaim && draft?.status === SelfServiceDraftStatus.COMPLETED);
  const formState = useSelfServiceDraftCompleteForm(canSubmit ? draft : undefined);

  const onUnclaim = async () => {
    if (!draft || !canUnclaim || isMutating.current) return;
    isMutating.current = true;
    try {
      await unclaimDraft(draft.id).unwrap();
      toast.success('Draft unclaimed. Another officer can now claim it.');
      navigate('/parcels/self-service', { replace: true });
    } catch (error) {
      toast.error(getErrorMessage(error, '') || 'Failed to unclaim this booking draft');
    } finally {
      isMutating.current = false;
    }
  };

  const onSubmit = async (values: ParcelBookingFormValues) => {
    const parcel = values.parcels[0];
    if (!draft || !parcel || !canSubmit || isMutating.current) return;
    const locationError = getRequiredPickupLocationError({
      destinationId: parcel.destinationBranchId,
      pickupLocationId: parcel.destinationLocationId,
      options: formState.locationOptions,
      loading: formState.isLoadingLocations,
      failed: formState.locationsFailed,
    });
    if (locationError) {
      formState.form.setError('parcels.0.destinationLocationId', {
        type: 'validate',
        message: locationError,
      });
      toast.error(locationError);
      return;
    }
    isMutating.current = true;
    try {
      const input: CompleteSelfServiceDraftInput = {
        id: draft.id,
        destinationId: parcel.destinationBranchId,
        pickupLocationId: parcel.destinationLocationId,
        parcelDetails: parcel.parcelDetails,
        chargeCedis: sanitizeString(parcel.charge).replace(/,/g, ''),
        chargeAgentUserId: parcel.chargeAgentUserId || null,
        relatedStaffId: parcel.relatedStaffId || null,
        paymentResponsibility: parcel.paymentResponsibility,
        senderSettlementMode: parcel.senderSettlementMode,
        senderPartialPaymentCedis:
          parcel.paymentResponsibility === 'SPLIT'
            ? sanitizeString(parcel.senderPartialPayment).replace(/,/g, '')
            : null,
        callSender: parcel.callSender,
        homeDeliveryRequested: parcel.homeDeliveryRequested,
      };
      const response = await completeDraft(input).unwrap();
      setReceipt(
        buildSelfServiceCompletionReceipt({
          draft,
          input,
          sourceBranchName: formState.sourceBranchName,
          response,
          destinationBranchName:
            formState.destinationBranchOptions.find((branch) => branch.id === input.destinationId)
              ?.name ?? '-',
          destinationLocationName:
            formState.locationOptions.find((location) => location.id === input.pickupLocationId)
              ?.name ?? '-',
        }),
      );
      toast.success(`Booking created: ${response.parcels[0]?.trackingCode ?? response.bookingId}`);
    } catch (error) {
      toast.error(getErrorMessage(error, '') || 'Failed to complete this booking');
    } finally {
      isMutating.current = false;
    }
  };
  const onLocationNameChange = (locationId: string) => {
    const name =
      formState.locationOptions.find((location) => location.id === locationId)?.name ?? '';
    formState.setValue('parcels.0.destinationLocationName', name, { shouldDirty: true });
  };
  return {
    ...formState,
    receipt,
    onDone: () => navigate('/parcels/self-service'),
    draft,
    isLoading: !draft && isFetching,
    isError,
    canSubmit,
    canUnclaim,
    isSubmitting,
    isUnclaiming,
    onSubmit,
    onUnclaim,
    onLocationNameChange,
    isCustomerEditorOpen,
    openCustomerEditor: () => setIsCustomerEditorOpen(true),
    closeCustomerEditor: () => setIsCustomerEditorOpen(false),
  };
}
