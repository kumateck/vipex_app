import { useMemo } from 'react';
import { StackedCell, type VxColumnDef, RowActionsCell } from '@/shared/datatable';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { SelfServiceDraftStatus } from '@/db/schemas/enums';
import { formatDateTime } from '@/lib/dates';
import type { SelfServiceDraft } from '../../api/self-service-agent.api';

const phones = (first: string | null | undefined, second: string | null | undefined) =>
  second ? `${first ?? ''} / ${second}` : first;

function statusLabel(row: SelfServiceDraft, expired: boolean) {
  if (expired) return 'Expired';
  return row.status === SelfServiceDraftStatus.CLAIMED ? 'Claimed' : 'New';
}

/** Booking | Customer (sender, receiver) | Parcel (content, value) | Status | Submitted | Action. */
export function useSelfServiceQueueColumns(input: {
  canComplete: boolean;
  userId?: string;
  isClaiming: boolean;
  onComplete: (draft: SelfServiceDraft) => void;
  onReopen: (draft: SelfServiceDraft) => void;
  onView: (draft: SelfServiceDraft) => void;
  /** The Expired tab: status "Expired", the expiry time, and Reopen instead of Complete. */
  expired: boolean;
}) {
  return useMemo<VxColumnDef<SelfServiceDraft>[]>(
    () => [
      {
        id: 'customer',
        header: 'Customer',
        accessorFn: (row) => row.senderFullname,
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Sender', value: row.original.senderFullname, strong: true },
              {
                label: 'Telephone',
                value: phones(row.original.senderPhone, row.original.senderPhone2),
              },
              { label: 'Receiver', value: row.original.receiverFullname, strong: true },
              {
                label: 'Telephone',
                value: phones(row.original.receiverPhone, row.original.receiverPhone2),
              },
            ]}
          />
        ),
      },
      {
        accessorKey: 'parcelContent',
        header: 'Parcel',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Content', value: row.original.parcelContent, strong: true },
              {
                label: 'Value',
                value: `GH₵${(row.original.parcelValuePsw / 100).toFixed(2)}`,
              },
            ]}
          />
        ),
      },
      {
        id: 'status',
        header: 'Status',
        accessorFn: (row) => statusLabel(row, input.expired),
        cell: ({ row, getValue }) => (
          <Badge
            variant={
              input.expired
                ? 'destructive'
                : row.original.status === SelfServiceDraftStatus.CLAIMED
                  ? 'secondary'
                  : 'outline'
            }
          >
            {String(getValue())}
          </Badge>
        ),
      },
      {
        accessorKey: 'createdAt',
        header: 'Submitted',
        cell: ({ row }) =>
          input.expired ? (
            <StackedCell
              lines={[
                { label: 'Submitted', value: formatDateTime(row.original.createdAt) },
                { label: 'Expired', value: formatDateTime(row.original.expiresAt) },
              ]}
            />
          ) : (
            formatDateTime(row.original.createdAt)
          ),
      },
      {
        id: 'actions',
        header: 'Action',
        enableSorting: false,
        cell: ({ row }) => (
          <RowActionsCell
            label="Booking actions"
            primary={
              input.expired ? (
                input.canComplete ? (
                  <Button
                    size="sm"
                    disabled={input.isClaiming}
                    onClick={() => input.onReopen(row.original)}
                  >
                    Reopen
                  </Button>
                ) : null
              ) : input.canComplete &&
                (!row.original.claimedBy || row.original.claimedBy === input.userId) ? (
                <Button
                  size="sm"
                  disabled={input.isClaiming}
                  onClick={() => input.onComplete(row.original)}
                >
                  {row.original.status === SelfServiceDraftStatus.PENDING
                    ? 'Claim draft'
                    : 'Complete'}
                </Button>
              ) : null
            }
            actions={[
              {
                label: input.expired ? 'View' : 'View / Edit',
                onSelect: () => input.onView(row.original),
              },
            ]}
          />
        ),
      },
    ],
    [
      input.expired,
      input.canComplete,
      input.userId,
      input.isClaiming,
      input.onComplete,
      input.onReopen,
      input.onView,
    ],
  );
}
