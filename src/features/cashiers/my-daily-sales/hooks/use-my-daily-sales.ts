import { useMemo, useRef, useState } from 'react';
import { PAGE_STYLES, useRoutedDocumentPrint } from '@/features/printing';
import {
  parseDateInputValue,
  toDateInputValue,
  todayDateInputValue,
} from '@/features/reporting/components/daily-cashier-sales/daily-cashier-sales-utils';
import { canViewMyDailySales } from '@/shared/reporting';
import { useAuthStore } from '@/stores/auth-store';
import { useGetMyDailySalesQuery } from '../services';
import { salesDisplay } from '../utils';

export function useMyDailySales() {
  const user = useAuthStore((state) => state.user);
  const [date, setDate] = useState(todayDateInputValue);
  const allowed = canViewMyDailySales(user);
  const viewerKey = [user?.company?.id, user?.branch?.id, user?.id].join(':');
  const { currentData, isFetching, error, refetch } = useGetMyDailySalesQuery(
    { date, viewerKey },
    { skip: !allowed, refetchOnMountOrArgChange: true },
  );
  const report = allowed && !error ? currentData : undefined;
  const display = useMemo(() => report && salesDisplay(report), [report]);
  const printRef = useRef<HTMLDivElement>(null);
  const print = useRoutedDocumentPrint({
    contentRef: printRef,
    documentTitle: `my-daily-sales-${date}`,
    layout: 'report-a4',
    pageStyle: PAGE_STYLES['report-a4'],
  });

  return {
    user,
    allowed,
    date: parseDateInputValue(date),
    selectDate: (day?: Date) => {
      if (day) setDate(toDateInputValue(day));
    },
    report,
    display,
    isFetching,
    error,
    refresh: () => void refetch(),
    printRef,
    print,
  };
}
