import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { canViewMyDailySales, type MyDailySalesReport } from '@/shared/reporting';
import { useAuth } from '@mobile/providers/auth-provider';
import { getMobileErrorMessage } from '@mobile/lib/mobile-error-message';
import { getMyDailySales } from '../services';

type Result = { key: string; report?: MyDailySalesReport; error?: string };

export function useMyDailySales() {
  const { session, withAuth } = useAuth();
  const { user } = session;
  const allowed = canViewMyDailySales(user);
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [result, setResult] = useState<Result>();
  const [loading, setLoading] = useState(true);
  const request = useRef(0);
  const key = [
    user?.id ?? user?.sub,
    user?.company?.id ?? user?.companyId,
    user?.branch?.id ?? user?.branchId,
    date,
  ].join(':');

  const refresh = useCallback(async () => {
    if (!allowed) return;
    const id = ++request.current;
    setLoading(true);
    try {
      const report = await withAuth((token) => getMyDailySales(token, date));
      if (id === request.current) setResult({ key, report });
    } catch (error) {
      if (id === request.current)
        setResult({ key, error: getMobileErrorMessage(error, 'Could not load daily sales.') });
    } finally {
      if (id === request.current) setLoading(false);
    }
  }, [allowed, date, key, withAuth]);

  useFocusEffect(
    useCallback(() => {
      void refresh();
      return () => {
        request.current++;
      };
    }, [refresh]),
  );

  const current = allowed && result?.key === key ? result : undefined;
  return {
    allowed,
    date,
    setDate,
    refresh,
    loading: loading || !current,
    report: current?.report,
    error: current?.error,
    branch: user?.branch?.name,
  };
}
