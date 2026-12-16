import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { ApiRequestError, mobileApiGet, mobileApiPost } from '@mobile/lib/api';
import { getMobileErrorMessage } from '@mobile/lib/mobile-error-message';
import { useAuth } from '@mobile/providers/auth-provider';
import { getReceiverOtpRemainingSeconds } from '@/shared/shipments/receiver-otp-session';
import { withRiderRequestDeadline } from '../../services/rider-request-deadline';

type Target = 'main' | 'second';
type Action = 'send' | 'verify';
type State = {
  key: string;
  code: string;
  expiresAt?: string;
  resendAvailableAt?: string;
  token?: string;
  offsetMs?: number;
  error?: string;
};
type OtpClock = { expiresAt: string; serverNow?: string };
type OtpSent = OtpClock & { resendAvailableAt?: string };
type OtpSession = OtpSent & { verificationToken?: string };
type OtpVerified = OtpClock & { verificationToken: string };

function otpClock(result: OtpClock) {
  const serverTime = Date.parse(result.serverNow ?? '');
  const now = Date.now();
  return { now, offsetMs: Number.isFinite(serverTime) ? serverTime - now : 0 };
}

export function useRiderDeliveryOtp(parcelId: string, targetReceiver: Target, receiverKey: string) {
  const { withAuth } = useAuth();
  const key = `${parcelId}:${receiverKey}`;
  const [state, setState] = useState<State>({ key, code: '' });
  const [action, setAction] = useState<Action>();
  const pending = useRef(false);
  const [now, setNow] = useState(() => Date.now());
  const current = state.key === key ? state : { key, code: '' };
  const serverTime = now + (current.offsetMs ?? 0);
  const remaining = getReceiverOtpRemainingSeconds(current.expiresAt ?? null, serverTime);
  const resendIn = getReceiverOtpRemainingSeconds(current.resendAvailableAt ?? null, serverTime);
  const ticking = remaining > 0 || resendIn > 0;

  useEffect(() => {
    if (!ticking) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') setNow(Date.now());
    });
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, [ticking]);

  const loadSession = useCallback(
    () =>
      withAuth((auth) =>
        mobileApiGet<OtpSession | null>({
          path: `/deliveries/dd/${parcelId}/otp/session`,
          token: auth,
          query: { targetReceiver },
        }),
      ),
    [parcelId, targetReceiver, withAuth],
  );

  useEffect(() => {
    let active = true;
    void loadSession()
      .then((session) => {
        if (!active || !session || pending.current) return;
        const clock = otpClock(session);
        setNow(clock.now);
        setState((previous) => {
          if (previous.key === key && previous.expiresAt) return previous;
          return {
            key,
            code: '',
            expiresAt: session.expiresAt,
            token: session.verificationToken,
            offsetMs: clock.offsetMs,
            resendAvailableAt: session.resendAvailableAt,
          };
        });
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [key, loadSession]);

  function fromSession(session: OtpSession, code = ''): State {
    const clock = otpClock(session);
    setNow(clock.now);
    return {
      key,
      code,
      expiresAt: session.expiresAt,
      token: session.verificationToken,
      offsetMs: clock.offsetMs,
      resendAvailableAt: session.resendAvailableAt,
    };
  }

  async function run(nextAction: Action, request: () => Promise<State>) {
    if (pending.current) return;
    pending.current = true;
    setAction(nextAction);
    setState({ ...current, error: undefined });
    try {
      setState(
        await withRiderRequestDeadline(
          request,
          26_000,
          'The server took too long to respond. Try again.',
        ),
      );
    } catch (error) {
      const message = getMobileErrorMessage(error, 'Unable to contact the server. Try again.');
      setState({ ...current, error: message });
      if (nextAction === 'send' || !(error instanceof ApiRequestError && error.status === 400)) {
        // A lost response can still leave a valid code or verification on the server.
        void loadSession()
          .then((session) => {
            if (
              !session ||
              pending.current ||
              (nextAction === 'verify' && !session.verificationToken)
            )
              return;
            const restored = fromSession(session);
            setState((previous) =>
              previous.key === key && previous.error === message
                ? { ...restored, code: previous.code, error: previous.error }
                : previous,
            );
          })
          .catch(() => undefined);
      }
    } finally {
      pending.current = false;
      setAction(undefined);
    }
  }

  return {
    action,
    remaining,
    resendIn,
    code: current.code,
    error: current.error,
    hasSent: Boolean(current.expiresAt),
    sent: remaining > 0 && !current.token,
    token: remaining > 0 ? current.token : undefined,
    verificationExpired: Boolean(current.token) && remaining === 0,
    busy: Boolean(action),
    setCode: (value: string) =>
      setState({ ...current, error: undefined, code: value.replace(/\D/g, '').slice(0, 6) }),
    send: () => {
      if (resendIn > 0) return;
      return run('send', async () => {
        const sent = await withAuth((auth) =>
          mobileApiPost<OtpSent>({
            path: `/deliveries/dd/${parcelId}/otp/request`,
            token: auth,
            body: { targetReceiver },
            timeoutMs: 22_000,
          }),
        );
        const clock = otpClock(sent);
        setNow(clock.now);
        return {
          key,
          code: '',
          expiresAt: sent.expiresAt,
          offsetMs: clock.offsetMs,
          resendAvailableAt: sent.resendAvailableAt ?? new Date(clock.now + 60_000).toISOString(),
        };
      });
    },
    verify: () => {
      if (remaining === 0 || current.code.length !== 6) return;
      return run('verify', async () => {
        const verified = await withAuth((auth) =>
          mobileApiPost<OtpVerified>({
            path: `/deliveries/dd/${parcelId}/otp/verify`,
            token: auth,
            body: { targetReceiver, otp: current.code },
          }),
        );
        const clock = otpClock(verified);
        setNow(clock.now);
        return {
          ...current,
          token: verified.verificationToken,
          expiresAt: verified.expiresAt,
          offsetMs: clock.offsetMs,
          error: undefined,
        };
      });
    },
  };
}
