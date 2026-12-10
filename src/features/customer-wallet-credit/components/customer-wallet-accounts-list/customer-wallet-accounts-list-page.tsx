import { Link } from 'react-router-dom';
import { PermissionGuard } from '@/components/permissions/permission-guard';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ServerDataTable } from '@/shared/datatable';
import { FilterBar, ListPage } from '@/shared/layout';
import { PermissionKeys } from '@/shared/permissions/constants';
import type { CustomerWalletAccount } from '../../api/customer-wallet-credit.api';
import { useWalletAccountsList, type CreditFilter } from '../../hooks/use-wallet-accounts-list';
import { useWalletAccountColumns } from './use-wallet-account-columns';

const getRowId = (row: CustomerWalletAccount) => row.customerId;

export function CustomerWalletAccountsListPage() {
  const list = useWalletAccountsList();
  const columns = useWalletAccountColumns();
  const { table } = list;

  return (
    <ListPage
      title="Wallet / Credit Accounts"
      description="Customer credit status, outstanding balances and overdue items."
      actions={
        <PermissionGuard permissionKey={PermissionKeys.CanCreateCustomerWalletCreditPayments}>
          <Button asChild>
            <Link to="/customer-wallet-credit/payments/new">Record payment</Link>
          </Button>
        </PermissionGuard>
      }
    >
      <ServerDataTable
        label="Wallet and credit accounts"
        tableId="customer-wallet-accounts"
        columns={columns}
        getRowId={getRowId}
        columnToggle
        emptyTitle={list.filtered ? 'No accounts matched your filters' : 'No wallet accounts yet'}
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
            <Select
              value={list.creditFilter}
              onValueChange={(value) => list.setCreditFilter(value as CreditFilter)}
            >
              <SelectTrigger aria-label="Credit status" className="w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All credit status</SelectItem>
                <SelectItem value="enabled">Credit enabled</SelectItem>
                <SelectItem value="blocked">Credit blocked</SelectItem>
              </SelectContent>
            </Select>
            <Select
              value={list.overdueOnly ? 'yes' : 'no'}
              onValueChange={(value) => list.setOverdueOnly(value === 'yes')}
            >
              <SelectTrigger aria-label="Overdue" className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="no">All accounts</SelectItem>
                <SelectItem value="yes">Overdue only</SelectItem>
              </SelectContent>
            </Select>
          </FilterBar>
        }
        {...list.tableProps}
      />
    </ListPage>
  );
}
