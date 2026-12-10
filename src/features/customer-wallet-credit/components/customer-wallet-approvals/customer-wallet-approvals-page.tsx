import { useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { ServerDataTable } from '@/shared/datatable';
import { FilterBar, ListPage } from '@/shared/layout';
import type { CustomerWalletAccount } from '../../api/customer-wallet-credit.api';
import { useWalletApprovalsList } from '../../hooks/use-wallet-approvals-list';
import { useWalletApprovalColumns } from './use-wallet-approval-columns';

const getRowId = (row: CustomerWalletAccount) => row.customerId;

export function CustomerWalletApprovalsPage() {
  const list = useWalletApprovalsList();
  const { table, block, unblock, setOverdueOnly } = list;
  const onBlock = useCallback((id: string) => void block(id), [block]);
  const onUnblock = useCallback((id: string) => void unblock(id), [unblock]);
  const columns = useWalletApprovalColumns({ busy: list.busy, onBlock, onUnblock });

  return (
    <ListPage
      title="Wallet / Credit Approvals"
      description="Customers recommended for blocking or re-enabling credit."
    >
      <ServerDataTable
        label="Wallet and credit approvals"
        tableId="customer-wallet-approvals"
        columns={columns}
        getRowId={getRowId}
        emptyTitle="No approval items found"
        toolbar={
          <FilterBar
            search={{
              value: table.search,
              onChange: table.setSearch,
              placeholder: 'Search customer',
            }}
            active={list.filtered}
            onReset={list.reset}
          >
            <Button
              type="button"
              variant={list.overdueOnly ? 'default' : 'outline'}
              aria-pressed={list.overdueOnly}
              onClick={() => setOverdueOnly((value) => !value)}
            >
              {list.overdueOnly ? 'Overdue only: ON' : 'Overdue only: OFF'}
            </Button>
          </FilterBar>
        }
        {...list.tableProps}
      />
    </ListPage>
  );
}
