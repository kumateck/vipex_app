import { useState } from 'react';
import { differenceInCalendarDays, format, parseISO, startOfMonth } from 'date-fns';
import { formatInTimeZone } from 'date-fns-tz';
import type { DateRange } from 'react-day-picker';
import { BranchType } from '@/db/schemas/enums';
import type { CustomerPaymentRole, CustomerPerformanceReport } from '@/shared/reporting';
import { useAuthStore } from '@/stores/auth-store';
import {
  useGetCustomerPerformanceBranchesQuery,
  useLazyGetCustomerPerformanceQuery,
} from '../services';
import { useLoadedCustomerReport } from './use-loaded-customer-report';

const pageSize = 50;

export function useCustomerPerformance() {
  const user = useAuthStore((state) => state.user);
  const isHeadOffice = user?.branch?.type === BranchType.HEADOFFICE;
  const { data: branches = [], isError: branchesFailed } = useGetCustomerPerformanceBranchesQuery(
    undefined,
    { skip: !isHeadOffice },
  );
  const [dates, setDates] = useState<DateRange | undefined>(() => {
    const today = parseISO(formatInTimeZone(new Date(), 'Africa/Accra', 'yyyy-MM-dd'));
    return { from: startOfMonth(today), to: today };
  });
  const [branchId, setBranchId] = useState('all');
  const [role, setRole] = useState<CustomerPaymentRole>('all');
  const [page, setPage] = useState(1);
  const [printReport, setPrintReport] = useState<CustomerPerformanceReport>();
  const [loadReport, result] = useLazyGetCustomerPerformanceQuery();
  const { report, apply } = useLoadedCustomerReport<CustomerPerformanceReport>(
    `${user?.id}/${user?.company?.id}/${user?.branch?.id}`,
  );
  const pageCount = Math.ceil((report?.rows.length ?? 0) / pageSize);
  const currentPage = Math.min(page, Math.max(pageCount, 1));
  const pageStart = (currentPage - 1) * pageSize;
  const rangeDays =
    dates?.from && dates.to ? differenceInCalendarDays(dates.to, dates.from) + 1 : 0;
  const validDates = rangeDays >= 1 && rangeDays <= 366;

  function load() {
    if (!validDates || !dates?.from || !dates.to) return;
    setPage(1);
    setPrintReport(undefined);
    void apply(
      loadReport({
        from: format(dates.from, 'yyyy-MM-dd'),
        to: format(dates.to, 'yyyy-MM-dd'),
        branchId: isHeadOffice && branchId !== 'all' ? branchId : undefined,
        role,
      }),
    );
  }

  function openPrintPreview() {
    setPrintReport(report);
  }

  return {
    user,
    isHeadOffice,
    branches,
    branchesFailed,
    dates,
    setDates,
    branchId,
    setBranchId,
    role,
    setRole,
    pagination: { page: currentPage, pageCount, pageStart, pageSize, onPageChange: setPage },
    report,
    printReport: report ? printReport : undefined,
    closePrintPreview: () => setPrintReport(undefined),
    validDates,
    isFetching: result.isFetching,
    isError: result.isError,
    load,
    openPrintPreview,
  };
}
