import { useCallback, useMemo, useState } from 'react';
import { toast } from 'sonner';
import {
  useGetStockLotExpiryAlertsQuery,
  useRunStockLotExpirySweepMutation,
} from '@/features/inventory/api';
import { getErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useAuthStore } from '@/stores/auth-store';

export const DAYS_AHEAD = { min: 1, max: 180, default: 30 } as const;

/** Near-expiry lots for a look-ahead window, and the expiry sweep (same calls as before). */
export function useStockLotExpiryAlerts() {
  const companyId = useAuthStore((state) => state.user?.company?.id ?? null);
  const [daysAhead, setDaysAheadRaw] = useState<number>(DAYS_AHEAD.default);
  const [runSweep, { isLoading: sweeping }] = useRunStockLotExpirySweepMutation();
  const args = useMemo(() => ({ companyId: companyId ?? '', daysAhead }), [companyId, daysAhead]);
  const query = useGetStockLotExpiryAlertsQuery(args, { skip: !companyId });

  const setDaysAhead = useCallback((value: number) => {
    setDaysAheadRaw(
      Math.max(DAYS_AHEAD.min, Math.min(DAYS_AHEAD.max, value || DAYS_AHEAD.default)),
    );
  }, []);

  const sweep = useCallback(async () => {
    if (!companyId) return;
    try {
      const result = await runSweep({ companyId }).unwrap();
      toast.success(`Expired ${result.expiredCount} lots`);
      await query.refetch();
    } catch (error) {
      toast.error(getErrorMessage(error, '') || 'Sweep failed');
    }
  }, [companyId, query, runSweep]);

  return { query, daysAhead, setDaysAhead, sweep, canSweep: Boolean(companyId) && !sweeping };
}
