import { useEffect, useState } from 'react';
import { mobileApiGet, mobileApiPost } from '@mobile/lib/api';
import { getParcelDetails } from '@mobile/features/parcels/services/parcels-api';
import { useAuth } from '@mobile/providers/auth-provider';
import { usePickupOtp } from '@mobile/features/operations/office-pickup/hooks';
import { getMobileErrorMessage } from '@mobile/lib/mobile-error-message';
import { notifySuccess } from '@mobile/lib/notify';
import { PaymentMethod } from '@mobile/constants/payment';
import type { ParcelFullDetails } from '@mobile/types/parcels';

export function useDelegatedHandover(parcelId: string, delegationId: string, onSaved: () => void) {
  const { withAuth } = useAuth();
  const otp = usePickupOtp({ parcelId, phoneSlot: 'primary', isWhatsAppAvailable: false });
  const [details, setDetails] = useState<ParcelFullDetails | null>(null);
  const [staff, setStaff] = useState<Array<{ id: string; fullname: string }>>([]);
  const [selectedStaff, setSelectedStaff] = useState('');
  const [method, setMethod] = useState<number>(PaymentMethod.CASH);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [handoverId, setHandoverId] = useState('');
  const [signature, setSignature] = useState('');
  const [target, setTarget] = useState<'main' | 'second'>('main');

  useEffect(() => {
    let active = true;
    void withAuth((token) =>
      Promise.all([
        getParcelDetails(token, parcelId, { pickupQueueTodayOnly: true }),
        mobileApiGet<Array<{ id: string; fullname: string }>>({
          path: '/shipments/parcels/shelf-picker-staff',
          token,
        }),
      ]),
    )
      .then(([result, pickers]) => {
        if (!active) return;
        setDetails(result);
        setStaff(pickers);
      })
      .catch((cause) => {
        if (active)
          setError(getMobileErrorMessage(cause, 'Cannot load the parcel and shelf pickers.'));
      });
    return () => {
      active = false;
    };
  }, [parcelId, withAuth]);

  const associateId =
    details?.parcel.shelfPickerStaffId ?? details?.pickupQueue?.pickerStaffId ?? selectedStaff;
  const principalPsw = details?.summary?.outstandingPrincipalPsw;
  const storagePsw = details?.storageSettlement?.outstandingPsw;
  const withSaving = async (action: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (cause) {
      setError(getMobileErrorMessage(cause, 'Could not save delegated work.'));
    } finally {
      setBusy(false);
    }
  };
  return {
    details,
    staff,
    associateId,
    setSelectedStaff,
    method,
    setMethod,
    error,
    busy,
    handoverId,
    signature,
    setSignature,
    otp,
    principalPsw,
    storagePsw,
    target,
    setTarget,
    prepare: () =>
      withSaving(async () => {
        if (
          !details ||
          principalPsw === undefined ||
          storagePsw === undefined ||
          !associateId ||
          !otp.verificationToken
        )
          return;
        const result = await withAuth((token) =>
          mobileApiPost<{ handoverId: string }>({
            path: '/payments/collect-receiver-and-deliver',
            token,
            body: {
              parcelId,
              method,
              confirmedBy: associateId,
              receiverDelegationId: delegationId,
              amountCedis: (principalPsw / 100).toFixed(2),
              storageAmountCedis: (storagePsw / 100).toFixed(2),
              expectedReceiverId: details.parcel.receiverId,
              expectedSecondReceiverId: details.parcel.secondReceiverId ?? null,
              secondReceiverId: details.parcel.secondReceiverId ?? null,
              handoverTarget: target,
              receiverOtpTarget: 'main',
              receiverOtpVerificationToken: otp.verificationToken,
              requestSignature: true,
            },
          }),
        );
        setHandoverId(result.handoverId);
      }),
    sign: () =>
      withSaving(async () => {
        if (!handoverId || !signature) return;
        await withAuth((token) =>
          mobileApiPost({
            path: `/payments/receiver-handovers/${parcelId}/signature`,
            token,
            body: { handoverId, signature: { source: 'touchscreen', signatureImage: signature } },
          }),
        );
        notifySuccess('The signed handover is ready for desktop confirmation.');
        onSaved();
      }),
  };
}
