import { useState } from 'react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useSendRiderOtpMutation, useVerifyRiderOtpMutation } from '../api/rider-otp.api';

export function useRiderDeliveryOtp(
  parcelId: string | undefined,
  targetReceiver: 'main' | 'second',
) {
  const [request, setRequest] = useState({ sent: false, code: '', token: '', expiresAt: '' });
  const [sendOtp, sendState] = useSendRiderOtpMutation();
  const [verifyOtp, verifyState] = useVerifyRiderOtpMutation();
  const reset = () => setRequest({ sent: false, code: '', token: '', expiresAt: '' });
  return {
    ...request,
    token: Date.parse(request.expiresAt) > Date.now() ? request.token : '',
    reset,
    busy: sendState.isLoading || verifyState.isLoading,
    setCode: (code: string) =>
      setRequest({ ...request, code: code.replace(/\D/g, '').slice(0, 6) }),
    send: async () => {
      if (!parcelId) return;
      try {
        await sendOtp({ parcelId, targetReceiver }).unwrap();
        setRequest({ sent: true, code: '', token: '', expiresAt: '' });
      } catch (error) {
        toast.error(getErrorMessage(error, 'Could not send delivery OTP'));
      }
    },
    verify: async () => {
      if (!parcelId) return;
      try {
        const result = await verifyOtp({ parcelId, targetReceiver, otp: request.code }).unwrap();
        setRequest({ ...request, token: result.verificationToken, expiresAt: result.expiresAt });
      } catch (error) {
        toast.error(getErrorMessage(error, 'Could not verify delivery OTP'));
      }
    },
  };
}

export type RiderDeliveryOtp = ReturnType<typeof useRiderDeliveryOtp>;
