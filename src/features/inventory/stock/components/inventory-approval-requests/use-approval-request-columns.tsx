import { useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { tableDateTime, type VxColumnDef } from '@/shared/datatable';
import { StatusBadge } from '@/shared/layout';
import type { InventoryApprovalRequest } from '../../types/inventory-stock.types';
import {
  APPROVAL_ENTITY,
  APPROVAL_STATUS,
  labelOf,
  statusOf,
} from '../../utils/inventory-status-labels';

interface Options {
  isDeciding: boolean;
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
}

export function useApprovalRequestColumns({ isDeciding, onApprove, onReject }: Options) {
  return useMemo<VxColumnDef<InventoryApprovalRequest>[]>(
    () => [
      {
        id: 'entity',
        accessorFn: (row) => labelOf(APPROVAL_ENTITY, row.entityType),
        header: 'Entity',
        cell: ({ row }) => (
          <div className="space-y-0.5">
            <div>{labelOf(APPROVAL_ENTITY, row.original.entityType)}</div>
            <div className="text-muted-foreground font-mono text-xs">{row.original.entityId}</div>
          </div>
        ),
      },
      {
        accessorKey: 'amount',
        header: 'Amount',
        cell: ({ row }) => <span className="tabular-nums">{row.original.amount}</span>,
      },
      {
        id: 'status',
        accessorFn: (row) => statusOf(APPROVAL_STATUS, row.status).label,
        header: 'Status',
        cell: ({ row }) => {
          const status = statusOf(APPROVAL_STATUS, row.original.status);
          return <StatusBadge tone={status.tone}>{status.label}</StatusBadge>;
        },
      },
      {
        id: 'due',
        accessorFn: (row) => row.dueAt ?? '',
        header: 'Due',
        cell: ({ row }) => (
          <span className="tabular-nums">{tableDateTime(row.original.dueAt)}</span>
        ),
      },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        enableHiding: false,
        cell: ({ row }) => (
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={isDeciding}
              onClick={() => onApprove(row.original.id)}
            >
              Approve
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={isDeciding}
              onClick={() => onReject(row.original.id)}
            >
              Reject
            </Button>
          </div>
        ),
      },
    ],
    [isDeciding, onApprove, onReject],
  );
}
