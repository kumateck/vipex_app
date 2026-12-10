import { useMemo, useState } from 'react';
import { useServerTable } from '@/shared/datatable';
import type { CashierSession, CashierSessionListQuery } from '../../types/cashier.types';
import { useListSessionsQuery } from '../../api/cashiers.api';

export type CashierSessionsView = 'all' | 'active' | 'history' | 'open' | 'close';

function getDateRange(dateInput: Date): { dateFrom: string; dateTo: string } {
  const start = new Date(dateInput);
  start.setHours(0, 0, 0, 0);
  const end = new Date(dateInput);
  end.setHours(23, 59, 59, 999);
  return { dateFrom: start.toISOString(), dateTo: end.toISOString() };
}

const NONE: CashierSession[] = [];

/** Sessions for one day (paged, sortable, searchable), narrowed to the view's status. */
export function useCashierSessionList(args: {
  view: CashierSessionsView;
  scopedBranchId: string | null;
  enabled: boolean;
}) {
  const { view, scopedBranchId, enabled } = args;
  const [selectedDate, setSelectedDate] = useState<Date>(() => new Date());
  const { dateFrom, dateTo } = getDateRange(selectedDate);
  const activeOnly = view === 'active' || view === 'close' ? true : null;
  const table = useServerTable({ resetKey: `${dateFrom}|${scopedBranchId}|${activeOnly}` });

  const query = useMemo<CashierSessionListQuery>(
    () => ({
      page: table.page,
      pageSize: table.pageSize,
      search: table.request.search,
      sort: table.request.sort,
      dateFrom,
      dateTo,
      filters: { branchId: scopedBranchId, activeOnly },
    }),
    [
      activeOnly,
      dateFrom,
      dateTo,
      scopedBranchId,
      table.page,
      table.pageSize,
      table.request.search,
      table.request.sort,
    ],
  );
  const listQuery = useListSessionsQuery(query, { skip: !enabled });
  const all = listQuery.data?.data ?? NONE;
  const rows = useMemo(
    () =>
      all.filter((session) => {
        if (view === 'history') return session.status !== 'ACTIVE';
        if (view === 'active' || view === 'close') return session.status === 'ACTIVE';
        return true;
      }),
    [all, view],
  );

  return {
    table,
    listQuery,
    rows,
    selectedDate,
    onDateChange: (next: Date | undefined) => {
      if (next) setSelectedDate(next);
    },
  };
}
