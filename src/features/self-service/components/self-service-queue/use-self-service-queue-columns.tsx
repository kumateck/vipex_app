import { useMemo } from 'react';
import { StackedCell, type VxColumnDef } from '@/shared/datatable';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { SelfServiceDraftStatus } from '@/db/schemas/enums';
import { formatDateTime } from '@/lib/dates';
import type { SelfServiceDraft } from '../../api/self-service-agent.api';
import { formatSelfServiceGroupLabel } from '@/shared/self-service/group-label';

const phones = (first: string | null | undefined, second: string | null | undefined) =>
  second ? `${first ?? ''} / ${second}` : first;

/** Booking | Customer (sender, receiver) | Parcel (content, value) | Status | Submitted | Action. */
export function useSelfServiceQueueColumns(input: {
  canComplete: boolean;
  userId?: string;
  isClaiming: boolean;
  onComplete: (draft: SelfServiceDraft) => void;
  onView: (draft: SelfServiceDraft) => void;
}) {
  return useMemo<VxColumnDef<SelfServiceDraft>[]>(
    () => [
      {
        id: 'bookingCode',
        header: 'Booking',
        // Includes the group code so searching it lists every draft of the submission.
        accessorFn: (row) => `${row.id} ${formatSelfServiceGroupLabel(row) ?? ''}`,
        cell: ({ row }) => {
          const group = formatSelfServiceGroupLabel(row.original);
          return (
            <div>
              <div>{row.original.id}</div>
              {group ? <div className="text-xs text-muted-foreground">{group}</div> : null}
            </div>
          );
        },
      },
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
        accessorFn: (row) => (row.status === SelfServiceDraftStatus.CLAIMED ? 'Claimed' : 'New'),
        cell: ({ row, getValue }) => (
          <Badge
            variant={
              row.original.status === SelfServiceDraftStatus.CLAIMED ? 'secondary' : 'outline'
            }
          >
            {String(getValue())}
          </Badge>
        ),
      },
      {
        accessorKey: 'createdAt',
        header: 'Submitted',
        cell: ({ row }) => formatDateTime(row.original.createdAt),
      },
      {
        id: 'actions',
        header: 'Action',
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => input.onView(row.original)}>
              View / Edit
            </Button>
            {input.canComplete &&
            (!row.original.claimedBy || row.original.claimedBy === input.userId) ? (
              <Button
                size="sm"
                disabled={input.isClaiming}
                onClick={() => input.onComplete(row.original)}
              >
                Complete
              </Button>
            ) : null}
          </div>
        ),
      },
    ],
    [input.canComplete, input.userId, input.isClaiming, input.onComplete, input.onView],
  );
}
