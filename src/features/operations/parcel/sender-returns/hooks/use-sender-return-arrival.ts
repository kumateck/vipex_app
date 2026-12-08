import { useState } from 'react';
import { MAX_RETURN_CHARGE_PSW } from '@/shared/shipments/sender-return';

export function useSenderReturnArrival(currentChargePsw: number, canAddCharge: boolean) {
  const [returnTag, setReturnTag] = useState('');
  const [charge, setCharge] = useState('');
  const amount = canAddCharge ? charge.trim() : '';
  const validFormat = !amount || /^\d{1,8}(?:\.\d{1,2})?$/.test(amount);
  const additionalReturnChargePsw = validFormat ? Math.round(Number(amount) * 100) : 0;
  const totalChargePsw = currentChargePsw + additionalReturnChargePsw;
  let chargeError: string | undefined;
  if (!validFormat) {
    chargeError = 'Enter a positive amount or zero with up to two decimal places.';
  } else if (additionalReturnChargePsw > 0 && totalChargePsw > MAX_RETURN_CHARGE_PSW) {
    chargeError = 'The total return charge cannot exceed GHS 99,999,999.99.';
  }

  return {
    returnTag,
    setReturnTag,
    charge,
    setCharge,
    chargeError,
    totalChargePsw,
    canSubmit: Boolean(returnTag.trim()) && !chargeError,
    evidence: {
      returnTag: returnTag.trim(),
      additionalReturnChargePsw: additionalReturnChargePsw || undefined,
    },
  };
}
