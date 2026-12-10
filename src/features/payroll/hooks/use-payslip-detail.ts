import { useCallback, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { useAuthStore, type AuthUser } from '@/stores/auth-store';
import { useGetPayslipDetailQuery } from '../api/payroll.api';
import { printPayslip } from '../utils/payslip-print';

/** Item type 1 is a deduction; everything else is an earning (as before). */
const DEDUCTION = 1;

/** One payslip with its earnings and deductions split, and printing. */
export function usePayslipDetail() {
  const { id = '' } = useParams<{ id: string }>();
  const companyName = useAuthStore(
    (state) => (state.user as AuthUser | null)?.company?.name ?? 'Company',
  );
  const query = useGetPayslipDetailQuery(id, { skip: !id });
  const data = query.data;
  const { earnings, deductions } = useMemo(() => {
    const items = data?.items ?? [];
    return {
      earnings: items.filter((item) => item.itemType !== DEDUCTION),
      deductions: items.filter((item) => item.itemType === DEDUCTION),
    };
  }, [data?.items]);
  const print = useCallback(async () => {
    if (data) await printPayslip(data, companyName);
  }, [companyName, data]);
  const notFound = !id || (!query.isLoading && !query.isFetching && !data && !query.error);
  return { id, query, data, earnings, deductions, print, notFound };
}
