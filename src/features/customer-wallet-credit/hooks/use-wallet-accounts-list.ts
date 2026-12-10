import { useCallback, useMemo, useState } from 'react';
import { serverListProps, useServerTable } from '@/shared/datatable';
import { useListCustomerWalletAccountsQuery } from '../api/customer-wallet-credit.api';

export type CreditFilter = 'all' | 'enabled' | 'blocked';

/** Wallet/credit accounts: search, credit-status and overdue filters with server paging. */
export function useWalletAccountsList() {
  const [creditFilter, setCreditFilter] = useState<CreditFilter>('all');
  const [overdueOnly, setOverdueOnly] = useState(false);
  // Same filter keys the API always received.
  const filters = useMemo(
    () => ({
      creditEligible: creditFilter === 'all' ? undefined : creditFilter === 'enabled',
      overdueOnly,
    }),
    [creditFilter, overdueOnly],
  );
  const table = useServerTable({ filters });
  const result = useListCustomerWalletAccountsQuery(table.request);
  const { setSearch } = table;
  const reset = useCallback(() => {
    setSearch('');
    setCreditFilter('all');
    setOverdueOnly(false);
  }, [setSearch]);
  return {
    table,
    tableProps: serverListProps(table, result, 'Wallet accounts could not be loaded.'),
    creditFilter,
    setCreditFilter,
    overdueOnly,
    setOverdueOnly,
    reset,
    filtered: table.search.trim() !== '' || creditFilter !== 'all' || overdueOnly,
  };
}
