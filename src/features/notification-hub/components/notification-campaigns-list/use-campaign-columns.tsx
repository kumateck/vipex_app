import { useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { StackedCell, type VxColumnDef } from '@/shared/datatable';
import { StatusBadge } from '@/shared/layout';
import type { NotificationCampaign } from '../../api/notification-hub.api';
import { campaignStatusLabel, campaignStatusTone } from '../../utils/notification-status';

/** Campaign (Name, Template) · Delivery (Channel, Audience) · Status · Action. Not sortable: the API pages without sorting. */
export function useCampaignColumns({
  busy,
  onSubmit,
  onSend,
}: {
  busy: boolean;
  onSubmit: (id: string) => void;
  onSend: (id: string) => void;
}) {
  return useMemo<VxColumnDef<NotificationCampaign>[]>(
    () => [
      {
        id: 'name',
        header: 'Campaign',
        enableSorting: false,
        cell: ({ row: { original: row } }) => (
          <StackedCell
            lines={[
              { label: 'Name', value: row.name, strong: true },
              { label: 'Template', value: row.templateName ?? '-' },
            ]}
          />
        ),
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
        id: 'status',
        header: 'Status',
        enableSorting: false,
        cell: ({ row }) => (
          <StatusBadge tone={campaignStatusTone(row.original.status)}>
            {campaignStatusLabel(row.original.status)}
          </StatusBadge>
        ),
      },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        cell: ({ row: { original: row } }) => (
          <div className="flex justify-end gap-2">
            {row.status === 0 || row.status === 3 ? (
              <Button size="sm" variant="outline" onClick={() => onSubmit(row.id)} disabled={busy}>
                Submit
              </Button>
            ) : null}
            {row.status === 2 ? (
              <Button size="sm" onClick={() => onSend(row.id)} disabled={busy}>
                Send
              </Button>
            ) : null}
          </div>
        ),
      },
    ],
    [busy, onSend, onSubmit],
  );
}
