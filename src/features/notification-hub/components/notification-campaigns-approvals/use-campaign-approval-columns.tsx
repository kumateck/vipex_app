import { useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { StackedCell, tableDateTime, type VxColumnDef } from '@/shared/datatable';
import type { NotificationCampaign } from '../../api/notification-hub.api';

/** Campaign · Delivery (Channel, Audience) · Created · Actions. Not sortable. */
export function useCampaignApprovalColumns({
  busy,
  onApprove,
  onReject,
}: {
  busy: boolean;
  onApprove: (id: string) => void;
  onReject: (row: NotificationCampaign) => void;
}) {
  return useMemo<VxColumnDef<NotificationCampaign>[]>(
    () => [
      {
        id: 'name',
        header: 'Campaign',
        enableSorting: false,
        cell: ({ row }) => <span className="font-medium">{row.original.name}</span>,
      },
      {
        id: 'delivery',
        header: 'Delivery',
        enableSorting: false,
        cell: ({ row: { original: row } }) => (
          <StackedCell
            lines={[
              { label: 'Channel', value: row.channel.toUpperCase() },
              { label: 'Audience', value: row.audienceType },
            ]}
          />
        ),
      },
      {
        id: 'createdAt',
        header: 'Created',
        enableSorting: false,
        cell: ({ row }) => tableDateTime(row.original.createdAt),
      },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        cell: ({ row: { original: row } }) => (
          <div className="flex justify-end gap-2">
            <Button size="sm" onClick={() => onApprove(row.id)} disabled={busy}>
              Approve
            </Button>
            <Button size="sm" variant="outline" onClick={() => onReject(row)} disabled={busy}>
              Reject
            </Button>
          </div>
        ),
      },
    ],
    [busy, onApprove, onReject],
  );
}
