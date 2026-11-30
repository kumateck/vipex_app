import { useState } from 'react';
import { mobileApiPost } from '@mobile/lib/api';
import { getMobileErrorMessage } from '@mobile/lib/mobile-error-message';
import { notifyError } from '@mobile/lib/notify';
import { useAuth } from '@mobile/providers/auth-provider';

type Target = 'main' | 'second';
type State = { key: string; code: string; sent: boolean; token?: string; expiresAt?: string };
const empty: Omit<State, 'key'> = { code: '', sent: false };

export function useRiderDeliveryOtp(parcelId: string, targetReceiver: Target, receiverKey: string) {
  const { withAuth } = useAuth();
  const key = `${parcelId}:${receiverKey}`;
  const [state, setState] = useState<State>({ ...empty, key });
  const [busy, setBusy] = useState(false);
  const current = state.key === key ? state : { ...empty, key };
  const token = Date.parse(current.expiresAt ?? '') > Date.now() ? current.token : undefined;

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await action();
    } catch (error) {
      notifyError('Delivery OTP', getMobileErrorMessage(error, 'Try again.'));
    } finally {
      setBusy(false);
    }
  };

  return {
    code: current.code,
    sent: current.sent,
    token,
    busy,
    setCode: (value: string) =>
      setState({ ...current, code: value.replace(/\D/g, '').slice(0, 6) }),
    send: () =>
      run(async () => {
        await withAuth((auth) =>
          mobileApiPost({
            path: `/deliveries/dd/${parcelId}/otp/request`,
            token: auth,
            body: { targetReceiver },
          }),
        );
        setState({ ...empty, key, sent: true });
      }),
    verify: () =>
      run(async () => {
        const verified = await withAuth((auth) =>
          mobileApiPost<{ verificationToken: string; expiresAt: string }>({
            path: `/deliveries/dd/${parcelId}/otp/verify`,
            token: auth,
            body: { targetReceiver, otp: current.code },
          }),
        );
        setState({ ...current, token: verified.verificationToken, expiresAt: verified.expiresAt });
      }),
  };
}
