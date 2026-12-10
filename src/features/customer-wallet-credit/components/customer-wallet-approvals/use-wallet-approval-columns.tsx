import { useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { StackedCell, type VxColumnDef } from '@/shared/datatable';
import type { CustomerWalletAccount } from '../../api/customer-wallet-credit.api';
import { approvalSignalLabel, formatMoneyPsw } from '../../utils/wallet-format';

interface Options {
  busy: boolean;
  onBlock: (customerId: string) => void;
  onUnblock: (customerId: string) => void;
}

/** Customer (Name, Telephone) · Outstanding · Ageing (Overdue days, Signal) · Action. */
export function useWalletApprovalColumns({ busy, onBlock, onUnblock }: Options) {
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
            ]}
          />
        ),
      },
      {
        id: 'outstanding',
        header: 'Outstanding',
        cell: ({ row }) => formatMoneyPsw(row.original.outstandingPsw),
      },
      {
        id: 'ageing',
        header: 'Ageing',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Overdue days', value: row.original.overdueDays, strong: true },
              { label: 'Signal', value: approvalSignalLabel(row.original.approvalStatus) },
            ]}
          />
        ),
      },
      {
        id: 'actions',
        header: 'Action',
        cell: ({ row }) => {
          const { approvalStatus, customerId } = row.original;
          if (approvalStatus === 'BLOCK_RECOMMENDED') {
            return (
              <Button disabled={busy} onClick={() => onBlock(customerId)}>
                Block credit
              </Button>
            );
          }
          if (approvalStatus === 'UNBLOCK_RECOMMENDED') {
            return (
              <Button variant="outline" disabled={busy} onClick={() => onUnblock(customerId)}>
                Enable credit
              </Button>
            );
          }
          return <span className="text-muted-foreground text-xs">No action</span>;
        },
      },
    ],
    [busy, onBlock, onUnblock],
  );
}
