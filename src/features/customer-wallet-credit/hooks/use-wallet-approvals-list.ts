import { useCallback, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { getErrorMessage as getApplicationErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { serverListProps, useServerTable } from '@/shared/datatable';
import {
  useBlockCustomerWalletAccountMutation,
  useListCustomerWalletApprovalsQuery,
  useUnblockCustomerWalletAccountMutation,
} from '../api/customer-wallet-credit.api';

/** Wallet/credit approval queue with the block and enable-credit actions. */
export function useWalletApprovalsList() {
  const [overdueOnly, setOverdueOnly] = useState(true);
  const filters = useMemo(() => ({ overdueOnly }), [overdueOnly]);
  const table = useServerTable({ filters });
  const result = useListCustomerWalletApprovalsQuery(table.request);
  const [blockAccount, { isLoading: isBlocking }] = useBlockCustomerWalletAccountMutation();
  const [unblockAccount, { isLoading: isUnblocking }] = useUnblockCustomerWalletAccountMutation();

  const block = useCallback(
    async (customerId: string) => {
      try {
        await blockAccount({ customerId }).unwrap();
        toast.success('Customer credit blocked');
      } catch (error) {
        toast.error(getApplicationErrorMessage(error, '') || 'Failed to block customer credit');
      }
    },
    [blockAccount],
  );

  const unblock = useCallback(
    async (customerId: string) => {
      try {
        await unblockAccount({ customerId }).unwrap();
        toast.success('Customer credit enabled');
      } catch (error) {
        toast.error(getApplicationErrorMessage(error, '') || 'Failed to enable customer credit');
      }
    },
    [unblockAccount],
  );

  const { setSearch } = table;
  const reset = useCallback(() => {
    setSearch('');
    setOverdueOnly(true);
  }, [setSearch]);

  return {
    table,
    tableProps: serverListProps(table, result, 'Approval items could not be loaded.'),
    overdueOnly,
    setOverdueOnly,
    reset,
    filtered: table.search.trim() !== '' || !overdueOnly,
    busy: isBlocking || isUnblocking,
    block,
    unblock,
  };
}
