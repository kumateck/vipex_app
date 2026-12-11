import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { StackedCell, type VxColumnDef, RowActionsCell } from '@/shared/datatable';
import { StatusBadge } from '@/shared/layout';
import type { NotificationTemplate } from '../../api/notification-hub.api';

/** Template (Name, Code) · Message (Channel, Subject) · Status · Actions. Not sortable. */
export function useTemplateColumns({
  isUpdating,
  onToggleActive,
}: {
  isUpdating: boolean;
  onToggleActive: (id: string, isActive: boolean) => void;
}) {
  return useMemo<VxColumnDef<NotificationTemplate>[]>(
    () => [
      {
        id: 'name',
        header: 'Template',
        enableSorting: false,
        cell: ({ row: { original: row } }) => (
          <StackedCell
            lines={[
              { label: 'Name', value: row.name, strong: true },
              { label: 'Code', value: row.code },
            ]}
          />
        ),
      },
      {
        id: 'message',
        header: 'Message',
        enableSorting: false,
        cell: ({ row: { original: row } }) => (
          <StackedCell
            lines={[
              { label: 'Channel', value: row.channel.toUpperCase() },
              { label: 'Subject', value: row.subject ?? '-' },
            ]}
          />
        ),
      },
      {
        id: 'status',
        header: 'Status',
        enableSorting: false,
        cell: ({ row }) => (
          <StatusBadge tone={row.original.isActive ? 'success' : 'neutral'}>
            {row.original.isActive ? 'Active' : 'Inactive'}
          </StatusBadge>
        ),
      },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        cell: ({ row: { original: row } }) => (
          <RowActionsCell
            label="Template actions"
            primary={
              <Button asChild size="sm" variant="outline">
                <Link to={`/notification-hub/templates/edit/${row.id}`}>Edit</Link>
              </Button>
            }
            actions={[
              {
                label: row.isActive ? 'Deactivate' : 'Activate',
                destructive: row.isActive,
                disabled: isUpdating,
                onSelect: () => onToggleActive(row.id, row.isActive),
              },
            ]}
          />
        ),
      },
    ],
    [isUpdating, onToggleActive],
  );
}
