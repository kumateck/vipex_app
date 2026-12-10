import { MoreHorizontal } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { PermissionGuard } from '@/components/permissions/permission-guard';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { StackedCell, tableDateTime, type VxColumnDef } from '@/shared/datatable';
import { StatusBadge } from '@/shared/layout';
import { PermissionKeys } from '@/shared/permissions/constants';
import type { ItSupportTicket } from '../api/it-support.api';
import { formatFileSize, prettyValue, ticketStatusTone } from '../utils/ticket-format';

interface TicketNames {
  user: Map<string, string>;
  branch: Map<string, string>;
  location: Map<string, string>;
}

const nameOf = (map: Map<string, string>, id: string | null, empty: string, unknown: string) =>
  id ? (map.get(id) ?? unknown) : empty;

/** Ticket · Status (Status, Priority, Category) · Assignment · Attachments · Created · Actions. */
export function useItSupportTicketColumns(
  names: TicketNames,
  onEdit: (ticket: ItSupportTicket) => void,
) {
  return useMemo<VxColumnDef<ItSupportTicket>[]>(
    () => [
      {
        id: 'subject',
        header: 'Ticket',
        accessorFn: (row) => row.subject,
        cell: ({ row: { original: row } }) => (
          <div className="max-w-80 min-w-48 space-y-1 whitespace-normal">
            <Link to={`/it-support/tickets/${row.id}`} className="font-medium hover:underline">
              {row.subject}
            </Link>
            {row.description ? (
              <p className="text-muted-foreground line-clamp-2 text-xs break-words">
                {row.description}
              </p>
            ) : null}
          </div>
        ),
      },
      {
        id: 'status',
        header: 'Status',
        accessorFn: (row) => row.status,
        cell: ({ row: { original: row } }) => (
          <StackedCell
            lines={[
              {
                label: 'Status',
                value: (
                  <StatusBadge tone={ticketStatusTone(row.status)}>
                    {prettyValue(row.status)}
                  </StatusBadge>
                ),
              },
              { label: 'Priority', value: prettyValue(row.priority) },
              { label: 'Category', value: prettyValue(row.category) },
            ]}
          />
        ),
      },
      {
        id: 'assignment',
        header: 'Assignment',
        enableSorting: false,
        cell: ({ row: { original: row } }) => (
          <StackedCell
            lines={[
              {
                label: 'Assigned to',
                value: nameOf(names.user, row.assignedToUserId, 'Unassigned', 'Unknown user'),
                strong: true,
              },
              {
                label: 'Branch',
                value: nameOf(names.branch, row.branchId, '-', 'Unknown branch'),
              },
              {
                label: 'Location',
                value: nameOf(names.location, row.locationId, '-', 'Unknown location'),
              },
            ]}
          />
        ),
      },
      {
        id: 'attachments',
        header: 'Attachments',
        enableSorting: false,
        cell: ({ row: { original: row } }) =>
          row.attachments.length ? (
            <div className="space-y-1">
              {row.attachments.map((attachment) => (
                <a
                  key={attachment.id}
                  href={attachment.url}
                  target="_blank"
                  rel="noreferrer"
                  className="block text-xs underline"
                >
                  {attachment.fileName} ({formatFileSize(attachment.sizeBytes)})
                </a>
              ))}
            </div>
          ) : (
            '-'
          ),
      },
      {
        id: 'createdAt',
        header: 'Created',
        accessorFn: (row) => row.createdAt ?? '',
        cell: ({ row }) => tableDateTime(row.original.createdAt),
      },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        cell: ({ row: { original: row } }) => (
          <div className="flex justify-end">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className="size-8"
                  aria-label="Ticket actions"
                >
                  <MoreHorizontal className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem asChild>
                  <Link to={`/it-support/tickets/${row.id}`}>Open details</Link>
                </DropdownMenuItem>
                <PermissionGuard permissionKey={PermissionKeys.CanUpdateItSupportTickets}>
                  <DropdownMenuItem onClick={() => onEdit(row)}>Update ticket</DropdownMenuItem>
                </PermissionGuard>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        ),
      },
    ],
    [names, onEdit],
  );
}
