import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@mobile/providers/auth-provider';
import { CashierType } from '@mobile/constants/payment';
import { getMobileErrorMessage } from '@mobile/lib/mobile-error-message';
import type {
  ReceiverDelegationMode,
  ReceiverDelegationOverview,
} from '@/shared/shipments/receiver-cashier-delegation';
import {
  assignReceiverDelegate,
  getReceiverDelegations,
  revokeReceiverDelegate,
} from '../services/receiver-delegation';

export function useReceiverDelegation(enabled: boolean) {
  const { session, withAuth } = useAuth();
  const isReceiverCashier =
    session.user?.cashierType === CashierType.TOBEPAID ||
    session.user?.cashierType === CashierType.FULL;
  const [data, setData] = useState<ReceiverDelegationOverview | null>(null);
  const [deviceBusy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const refresh = useCallback(async () => {
    if (!enabled || !isReceiverCashier) return;
    setError('');
    try {
      setData(await withAuth(getReceiverDelegations));
    } catch (cause) {
      setError(getMobileErrorMessage(cause, 'Could not load cashier delegation.'));
    }
  }, [enabled, isReceiverCashier, withAuth]);
  useEffect(() => void refresh(), [refresh]);

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await action();
      await refresh();
    } catch (cause) {
      setError(getMobileErrorMessage(cause, 'Could not update cashier delegation.'));
    } finally {
      setBusy(false);
    }
  };

  return {
    visible: enabled && isReceiverCashier,
    data,
    error,
    busy: deviceBusy,
    refresh,
    assign: (delegateId: string, mode: ReceiverDelegationMode) =>
      run(() => withAuth((token) => assignReceiverDelegate(token, delegateId, mode))),
    revoke: (id: string) => run(() => withAuth((token) => revokeReceiverDelegate(token, id))),
  };
}
