import { useCallback, useState } from 'react';
import type { RiderDoorstepRecord } from '@mobile/types/parcels';
import { useRiderDeliveryOtp } from './use-rider-delivery-otp';
import type { DeliveryHandoverInput, RiderSecondReceiver } from '../types';
import { useAddRiderSecondReceiver } from './use-add-rider-second-receiver';
import {
  getOutstandingDeliveryFeePsw,
  getOutstandingPrincipalPsw,
  getRiderHandoverReceiver,
} from '../utils';

export function useDeliveryHandoverForm(
  delivery: RiderDoorstepRecord,
  busy: boolean,
  onConfirm: (input: DeliveryHandoverInput) => void,
  onSecondReceiverSaved: (receiver: RiderSecondReceiver) => void,
) {
  const [signature, setSignature] = useState({ key: '', image: '' });
  const [principal, setPrincipal] = useState(() =>
    (getOutstandingPrincipalPsw(delivery) / 100).toFixed(2),
  );
  const [deliveryFee, setDeliveryFee] = useState(() =>
    (getOutstandingDeliveryFeePsw(delivery) / 100).toFixed(2),
  );
  const [target, setTarget] = useState<'main' | 'second'>('main');
  const secondReceiver = useAddRiderSecondReceiver(delivery.parcelId, (saved) => {
    onSecondReceiverSaved(saved);
    changeReceiver('second');
  });
  const otpRequired = delivery.requirePickupOtp ?? true;
  const receiverKey = `${target}:${delivery.secondReceiverId ?? ''}`;
  const otp = useRiderDeliveryOtp(delivery.parcelId, target, receiverKey);
  const signatureKey = otpRequired ? `${receiverKey}:${otp.token ?? ''}` : receiverKey;
  const canSign = !otpRequired || Boolean(otp.token);
  const signatureImage = signature.key === signatureKey ? signature.image : '';
  const setSignatureImage = useCallback(
    (image: string) => {
      setSignature({ key: signatureKey, image });
    },
    [signatureKey],
  );
  const receiver = getRiderHandoverReceiver(target, delivery);
  const principalAmountCedis = Number(principal || 0);
  const deliveryFeeAmountCedis = Number(deliveryFee || 0);
  const amountsValid =
    Number.isFinite(principalAmountCedis) &&
    Number.isFinite(deliveryFeeAmountCedis) &&
    principalAmountCedis >= 0 &&
    deliveryFeeAmountCedis >= 0;
  const canSubmit =
    Boolean(signatureImage) &&
    amountsValid &&
    !receiver.error &&
    canSign &&
    !busy &&
    !otp.busy &&
    !secondReceiver.editing;
  function changeReceiver(value: 'main' | 'second') {
    setTarget(value);
    setSignatureImage('');
  }

  return {
    otp,
    otpRequired,
    canSign,
    principal,
    setPrincipal,
    deliveryFee,
    setDeliveryFee,
    setSignatureImage,
    signatureKey,
    amountsValid,
    canSubmit,
    secondReceiver,
    receiver: {
      target,
      mainName: delivery.receiverName ?? 'Main receiver',
      mainPhone: delivery.receiverPhone,
      secondName: delivery.secondReceiverName ?? 'Not added',
      secondPhone: delivery.secondReceiverPhone,
      hasSecondReceiver: Boolean(delivery.secondReceiverId),
      error: receiver.error,
      setTarget: changeReceiver,
    },
    confirm: () => {
      if (!canSubmit) return;
      onConfirm({
        signatureImage,
        ...(otpRequired && otp.token ? { receiverOtpVerificationToken: otp.token } : {}),
        principalAmountCedis,
        deliveryFeeAmountCedis,
        ...receiver.input,
      });
    },
  };
}
