import { useMemo } from 'react';
import { StackedCell, type VxColumnDef } from '@/shared/datatable';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { ChargeApprovalsModel } from '../../hooks';
import type { ChargeCorrection } from '../../types';

const stamp = (value: string | null) => (value ? value.replace('T', ' ').slice(0, 16) : null);

function statusLabel(status: number) {
  if (status === 0) return 'Pending approval';
  return status === 1 ? 'Approved · CREDIT' : 'Rejected';
}

/** Booking | Customer | Charge (amount, method) | Reason | Status | Requested | Review | Action. */
export function useChargeApprovalColumns(model: ChargeApprovalsModel) {
  const { busy, userId, select } = model;
  return useMemo<VxColumnDef<ChargeCorrection>[]>(
    () => [
      {
        id: 'booking',
        header: 'Booking',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Booking', value: row.original.bookingCode, strong: true },
              { label: 'Tracking', value: row.original.trackingCode },
            ]}
          />
        ),
      },
      { id: 'customer', header: 'Customer', cell: ({ row }) => row.original.customerName },
      {
        id: 'charge',
        header: 'Charge',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              {
                label: 'Amount',
                value: (
                  <span className="tabular-nums">
                    GHS 0.00 → GHS {(row.original.chargePsw / 100).toFixed(2)}
                  </span>
                ),
                strong: true,
              },
              {
                label: 'Method',
                value: `${row.original.originalMethod === 4 ? 'CREDIT' : 'CASH'} → CREDIT`,
              },
            ]}
          />
        ),
      },
      {
        id: 'reason',
        header: 'Reason',
        cell: ({ row }) => (
          <p className="max-w-72 text-sm break-words whitespace-pre-wrap">{row.original.reason}</p>
        ),
      },
      {
        id: 'status',
        header: 'Status',
        cell: ({ row }) => (
          <Badge variant={row.original.status === 2 ? 'destructive' : 'outline'}>
            {statusLabel(row.original.status)}
          </Badge>
        ),
      },
      {
        id: 'requested',
        header: 'Requested',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'By', value: row.original.requestedByName },
              { label: 'At', value: stamp(row.original.requestedAt) },
            ]}
          />
        ),
      },
      {
        id: 'review',
        header: 'Review',
        cell: ({ row }) =>
          row.original.reviewedByName ? (
            <StackedCell
              lines={[
                { label: 'By', value: row.original.reviewedByName },
                { label: 'At', value: stamp(row.original.reviewedAt) },
                row.original.reviewNote ? { label: 'Note', value: row.original.reviewNote } : null,
              ]}
            />
          ) : (
            '-'
          ),
      },
      {
        id: 'actions',
        header: 'Action',
        cell: ({ row }) => {
          if (row.original.status !== 0) return null;
          if (row.original.requestedBy === userId) {
            return (
              <p className="text-muted-foreground max-w-48 text-xs">
                Awaiting another authorized staff member’s approval.
              </p>
            );
          }
          return (
            <Button size="sm" disabled={busy} onClick={() => select(row.original)}>
              Review correction
            </Button>
          );
        },
      },
    ],
    [busy, select, userId],
  );
}
