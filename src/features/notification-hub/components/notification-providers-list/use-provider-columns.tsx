import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { StackedCell, type VxColumnDef, RowActionsCell } from '@/shared/datatable';
import { StatusBadge } from '@/shared/layout';
import type { NotificationProvider } from '../../api/notification-hub.api';

/** Provider (Name, Key) · Channel · Status (Active, Default) · Actions. Not sortable. */
export function useProviderColumns({
  busy,
  onToggleActive,
  onSetDefault,
}: {
  busy: boolean;
  onToggleActive: (id: string, isActive: boolean) => void;
  onSetDefault: (id: string) => void;
}) {
  return useMemo<VxColumnDef<NotificationProvider>[]>(
    () => [
      {
        id: 'name',
        header: 'Provider',
        enableSorting: false,
        cell: ({ row: { original: row } }) => (
          <StackedCell
            lines={[
              { label: 'Name', value: row.name, strong: true },
              { label: 'Provider key', value: row.providerKey },
            ]}
          />
        ),
      },
      {
        id: 'channel',
        header: 'Channel',
        enableSorting: false,
        cell: ({ row }) => row.original.channel.toUpperCase(),
      },
      {
        id: 'status',
        header: 'Status',
        enableSorting: false,
        cell: ({ row: { original: row } }) => (
          <StackedCell
            lines={[
              {
                label: 'Status',
                value: (
                  <StatusBadge tone={row.isActive ? 'success' : 'neutral'}>
                    {row.isActive ? 'Active' : 'Inactive'}
                  </StatusBadge>
                ),
              },
              { label: 'Default', value: row.isDefault ? 'Yes' : 'No' },
            ]}
          />
        ),
      },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        cell: ({ row: { original: row } }) => (
          <RowActionsCell
            label="Provider actions"
            primary={
              <Button asChild size="sm" variant="outline">
                <Link to={`/notification-hub/providers/edit/${row.id}`}>Edit</Link>
              </Button>
            }
            actions={[
              {
                label: 'Set Default',
                disabled: row.isDefault || busy,
                onSelect: () => onSetDefault(row.id),
              },
              {
                label: row.isActive ? 'Deactivate' : 'Activate',
                destructive: row.isActive,
                disabled: busy,
                onSelect: () => onToggleActive(row.id, row.isActive),
              },
            ]}
          />
        ),
      },
    ],
    [busy, onSetDefault, onToggleActive],
  );
}
