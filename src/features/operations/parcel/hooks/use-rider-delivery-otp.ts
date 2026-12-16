import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/TheAduseiErrorResponse';
import {
  type RiderOtpSession,
  useLazyGetRiderOtpSessionQuery,
  useSendRiderOtpMutation,
  useVerifyRiderOtpMutation,
} from '../api/rider-otp.api';

const EMPTY_OTP = { key: '', code: '', token: '', deadline: 0 };

function toRequest(session: RiderOtpSession, key: string, now: number) {
  const serverNow = Date.parse(session.serverNow ?? '');
  const offset = Number.isFinite(serverNow) ? serverNow - now : 0;
  return {
    key,
    code: '',
    token: session.verificationToken ?? '',
    deadline: Date.parse(session.expiresAt) - offset,
  };
}

export function useRiderDeliveryOtp(
  parcelId: string | undefined,
  targetReceiver: 'main' | 'second',
) {
  const key = `${parcelId}:${targetReceiver}`;
  const [request, setRequest] = useState(EMPTY_OTP);
  const [now, setNow] = useState(() => Date.now());
  const formVersion = useRef(0);
  const [getSession, sessionState] = useLazyGetRiderOtpSessionQuery();
  const [sendOtp, sendState] = useSendRiderOtpMutation();
  const [verifyOtp, verifyState] = useVerifyRiderOtpMutation();
  const current = request.key === key ? request : { ...EMPTY_OTP, key };
  const active = current.deadline > now;
  const expired = Boolean(current.deadline) && !active;

  useEffect(() => {
    if (!parcelId) return;
    let open = true;
    const sessionRequest = getSession({ parcelId, targetReceiver });
    void sessionRequest
      .unwrap()
      .then((session) => {
        if (!open || !session) return;
        const timestamp = Date.now();
        setNow(timestamp);
        setRequest((previous) =>
          previous.key === key && previous.deadline ? previous : toRequest(session, key, timestamp),
        );
      })
      .catch(() => undefined);
    return () => {
      open = false;
      sessionRequest.unsubscribe();
    };
  }, [getSession, key, parcelId, targetReceiver]);

  useEffect(() => {
    if (!active) return;
    const updateTime = () => setNow(Date.now());
    const timer = window.setTimeout(updateTime, Math.max(0, current.deadline - Date.now()));
    document.addEventListener('visibilitychange', updateTime);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', updateTime);
    };
  }, [active, current.deadline, now]);

  function saveSession(session: RiderOtpSession) {
    const timestamp = Date.now();
    setNow(timestamp);
    setRequest(toRequest(session, key, timestamp));
  }

  return {
    code: current.code,
    token: active ? current.token : '',
    sent: active && !current.token,
    expired,
    verificationExpired: expired && Boolean(current.token),
    reset: () => {
      formVersion.current += 1;
      setRequest(EMPTY_OTP);
    },
    busy: sessionState.isFetching || sendState.isLoading || verifyState.isLoading,
    setCode: (code: string) =>
      setRequest({ ...current, code: code.replace(/\D/g, '').slice(0, 6) }),
    send: async () => {
      if (!parcelId) return;
      const version = formVersion.current;
      try {
        const result = await sendOtp({ parcelId, targetReceiver }).unwrap();
        if (version === formVersion.current) saveSession(result);
      } catch (error) {
        if (version === formVersion.current) {
          toast.error(getErrorMessage(error, 'Could not send delivery OTP'));
        }
      }
    },
    verify: async () => {
      if (!parcelId || current.deadline <= Date.now() || current.code.length !== 6) return;
      const version = formVersion.current;
      try {
        const result = await verifyOtp({ parcelId, targetReceiver, otp: current.code }).unwrap();
        if (version === formVersion.current) saveSession(result);
      } catch (error) {
        if (version === formVersion.current) {
          toast.error(getErrorMessage(error, 'Could not verify delivery OTP'));
        }
      }
    },
  };
}

export type RiderDeliveryOtp = ReturnType<typeof useRiderDeliveryOtp>;
