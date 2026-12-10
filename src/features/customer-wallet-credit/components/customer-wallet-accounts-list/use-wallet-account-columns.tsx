import { useMemo } from 'react';
import { StackedCell, type VxColumnDef } from '@/shared/datatable';
import { StatusBadge } from '@/shared/layout';
import type { CustomerWalletAccount } from '../../api/customer-wallet-credit.api';
import { approvalSignalLabel, formatMoneyPsw } from '../../utils/wallet-format';

/** Customer (Name, Telephone, Email) · Credit (Status, Signal) · Amounts · Ageing. */
export function useWalletAccountColumns() {
  return useMemo<VxColumnDef<CustomerWalletAccount>[]>(
    () => [
      {
        id: 'customer',
        header: 'Customer',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Name', value: row.original.fullname, strong: true },
              { label: 'Telephone', value: row.original.telephone },
              { label: 'Email', value: row.original.email },
            ]}
          />
        ),
      },
      {
        id: 'credit',
        header: 'Credit',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              {
                label: 'Status',
                value: (
                  <StatusBadge tone={row.original.creditEligible ? 'success' : 'danger'}>
                    {row.original.creditEligible ? 'Enabled' : 'Blocked'}
                  </StatusBadge>
                ),
              },
              { label: 'Signal', value: approvalSignalLabel(row.original.approvalStatus) },
            ]}
          />
        ),
      },
      {
        id: 'amounts',
        header: 'Amounts',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              {
                label: 'Outstanding',
                value: formatMoneyPsw(row.original.outstandingPsw),
                strong: true,
              },
              { label: 'Balance', value: formatMoneyPsw(row.original.balancePsw) },
            ]}
          />
        ),
      },
      {
        id: 'ageing',
        header: 'Ageing',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Overdue days', value: row.original.overdueDays, strong: true },
              { label: 'Open items', value: row.original.openItemsCount },
            ]}
          />
        ),
      },
    ],
    [],
  );
}
