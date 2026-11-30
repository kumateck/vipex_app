import { useParcelChargeExemption } from '@mobile/features/parcel-create/hooks/use-parcel-charge-exemption';
import { useState } from 'react';
import type { CompleteSelfServiceDraftInput, SelfServiceDraft } from '../types';
import {
  useParcelChargeAgents,
  useReceivingLocationOptions,
} from '@mobile/features/parcel-create/hooks';
import { getRequiredPickupLocationError } from '@/shared/shipments/pickup-location';
import { useAuth } from '@mobile/providers/auth-provider';

export function useSelfServiceCompletionForm(
  draft: SelfServiceDraft,
  canComplete: boolean,
  onComplete: (input: CompleteSelfServiceDraftInput) => Promise<unknown>,
) {
  const { session } = useAuth();
  const companyId = session.user?.company?.id ?? session.user?.companyId;
  const [parcelDetails, setParcelDetails] = useState('');
  const [homeDeliveryRequested, setHomeDeliveryRequested] = useState(false);
  const [chargeCedis, setChargeCedis] = useState('');
  const [chargeAgentUserId, setChargeAgentUserId] = useState('');
  const [locationSelection, setLocationSelection] = useState<{
    branchId: string;
    storedLocationId: string | null;
    id: string;
  } | null>(null);
  const chargeAgents = useParcelChargeAgents('self-service', canComplete);
  const [paymentResponsibility, setPaymentResponsibility] = useState<
    'SENDER' | 'RECEIVER' | 'SPLIT'
  >('SENDER');
  const [senderPartialPaymentCedis, setSenderPartialPaymentCedis] = useState('');
  const [callSenderSelection, setCallSenderSelection] = useState<{
    draftId: string;
    value: boolean;
  } | null>(null);
  const callSender =
    callSenderSelection?.draftId === draft.id ? callSenderSelection.value : draft.callSender;
  const setCallSender = (value: boolean) => setCallSenderSelection({ draftId: draft.id, value });
  const destinationId = draft.destinationBranchId ?? '';
  const exemption = useParcelChargeExemption(
    draft.senderCustomerType,
    draft.receiverCustomerType,
    destinationId,
    'self-service',
  );
  const isExempt = exemption.exemptionType != null;
  const {
    locationOptions,
    isLoadingLocations: locationsLoading,
    locationsFailed,
    retryLocations,
  } = useReceivingLocationOptions(companyId, destinationId, canComplete);
  const selectedLocationId =
    locationSelection?.branchId === destinationId &&
    locationSelection.storedLocationId === draft.destinationLocationId
      ? locationSelection.id
      : (draft.destinationLocationId ?? '');
  const pickupLocationId = locationOptions.some(({ id }) => id === selectedLocationId)
    ? selectedLocationId
    : '';
  const setPickupLocationId = (id: string) =>
    setLocationSelection({
      branchId: destinationId,
      storedLocationId: draft.destinationLocationId,
      id,
    });
  const locationError = getRequiredPickupLocationError({
    destinationId,
    pickupLocationId,
    options: locationOptions,
    loading: locationsLoading,
    failed: locationsFailed,
  });

  const valid = Boolean(
    canComplete &&
      !locationError &&
      parcelDetails.trim() &&
      (isExempt ||
        (Number(chargeCedis) > 0 &&
          !chargeAgents.loading &&
          !chargeAgents.failed &&
          chargeAgents.options.some((agent) => agent.value === chargeAgentUserId))) &&
      (exemption.exemptionType !== 5 || Boolean(exemption.relatedStaffId)),
  );

  const submit = () => {
    if (!valid) return;
    return onComplete({
      id: draft.id,
      destinationId,
      pickupLocationId,
      parcelDetails: parcelDetails.trim(),
      chargeCedis: isExempt ? '0' : chargeCedis,
      chargeAgentUserId: isExempt ? null : chargeAgentUserId,
      relatedStaffId: exemption.relatedStaffId || null,
      paymentResponsibility: isExempt ? 'SENDER' : paymentResponsibility,
      senderSettlementMode: 'PAY_NOW',
      senderPartialPaymentCedis:
        paymentResponsibility === 'SPLIT' ? senderPartialPaymentCedis : null,
      callSender,
      homeDeliveryRequested,
    });
  };
  return {
    exemption,
    parcelDetails,
    setParcelDetails,
    chargeCedis,
    setChargeCedis,
    pickupLocationId,
    setPickupLocationId,
    locationOptions,
    locationsLoading,
    locationsFailed,
    locationError,
    retryLocations,
    paymentResponsibility,
    setPaymentResponsibility,
    senderPartialPaymentCedis,
    setSenderPartialPaymentCedis,
    callSender,
    setCallSender,
    homeDeliveryRequested,
    setHomeDeliveryRequested,
    valid,
    submit,
    chargeAgent: {
      value: chargeAgentUserId,
      onChange: setChargeAgentUserId,
      options: chargeAgents.options,
      loading: chargeAgents.loading,
      failed: chargeAgents.failed,
      onRetry: chargeAgents.retry,
    },
  };
}
