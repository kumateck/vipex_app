import { useMemo, useState } from 'react';
import { useGetStockLotAnalyticsQuery } from '@/features/inventory/api';
import { useAuthStore } from '@/stores/auth-store';

/** Allowed values stay inside the API limits (1-180 and 1-365 days); defaults unchanged. */
export const NEAR_EXPIRY_OPTIONS = [7, 14, 30, 60, 90, 180] as const;
export const FEFO_LOOKBACK_OPTIONS = [30, 60, 90, 180, 365] as const;

export function useStockLotAnalytics() {
  const companyId = useAuthStore((state) => state.user?.company?.id ?? null);
  const [daysAhead, setDaysAhead] = useState(30);
  const [issueLookbackDays, setIssueLookbackDays] = useState(90);

  const arg = useMemo(
    () => ({ companyId: companyId ?? '', daysAhead, issueLookbackDays }),
    [companyId, daysAhead, issueLookbackDays],
  );
  const query = useGetStockLotAnalyticsQuery(arg, { skip: !companyId });

  return {
    query,
    daysAhead,
    setDaysAhead,
    issueLookbackDays,
    setIssueLookbackDays,
  };
}
