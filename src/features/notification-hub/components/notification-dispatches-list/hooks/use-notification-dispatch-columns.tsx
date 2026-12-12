import { useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { StackedCell, tableDateTime, type VxColumnDef, RowActionsCell } from '@/shared/datatable';
import { StatusBadge, type StatusTone } from '@/shared/layout';
import type { NotificationDispatch } from '../../../api/notification-hub.api';

const STATUS_TONE: Record<string, StatusTone> = {
  sent: 'success',
  failed: 'danger',
  pending: 'warning',
};

/** Recipient (Name, Address, Channel) · Message · Delivery (Status, Attempts, Error) · Created · Actions. */
export function useNotificationDispatchColumns({
  isRetrying,
  onView,
  onRetry,
}: {
  isRetrying: boolean;
  onView: (dispatch: NotificationDispatch) => void;
  onRetry: (id: string) => void;
}) {
  return useMemo<VxColumnDef<NotificationDispatch>[]>(
    () => [
      {
        id: 'recipient',
        header: 'Recipient',
        enableSorting: false,
        cell: ({ row: { original: row } }) => (
          <StackedCell
            lines={[
              { label: 'Name', value: row.recipientName ?? '-', strong: true },
              { label: 'Address', value: row.recipientAddress },
              { label: 'Channel', value: row.channel.toUpperCase() },
            ]}
          />
        ),
      },
      {
        id: 'message',
        header: 'Message',
        enableSorting: false,
        cell: ({ row }) => (
          <p
            className="line-clamp-2 max-w-[360px] break-words whitespace-pre-wrap"
            title={row.original.body}
          >
            {row.original.body}
          </p>
        ),
      },
      {
        id: 'delivery',
        header: 'Delivery',
        enableSorting: false,
        cell: ({ row: { original: row } }) => (
          <StackedCell
            lines={[
              {
                label: 'Status',
                value: (
                  <StatusBadge tone={STATUS_TONE[row.status] ?? 'neutral'}>
                    {row.status}
                  </StatusBadge>
                ),
              },
              { label: 'Attempts', value: row.attemptCount },
              {
                label: 'Error',
                value: (
                  <span
                    className="block max-w-[240px] truncate"
                    title={row.errorMessage ?? undefined}
                  >
                    {row.errorMessage ?? '-'}
                  </span>
                ),
              },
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
          <RowActionsCell
            label="Dispatch actions"
            primary={
              row.status === 'failed' ? (
                <Button size="sm" onClick={() => onRetry(row.id)} disabled={isRetrying}>
                  Retry
                </Button>
              ) : (
                <Button variant="outline" size="sm" onClick={() => onView(row)}>
                  View
                </Button>
              )
            }
            actions={[
              { label: 'View', hidden: row.status !== 'failed', onSelect: () => onView(row) },
            ]}
          />
        ),
      },
    ],
    [isRetrying, onRetry, onView],
  );
}
