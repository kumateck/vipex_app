import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConsignmentReceivingStatus } from '@/db/schemas/enums';
import { formatDateTime } from '@/lib/dates';
import { StackedCell, type VxColumnDef } from '@/shared/datatable';
import type { IncomingConsignmentRow } from '../../api/parcel.api';

function formatDate(value: string | null | undefined) {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return formatDateTime(date);
}

function statusBadge(row: IncomingConsignmentRow) {
  if (row.status === ConsignmentReceivingStatus.CLOSED) {
    return (
      <Badge className="bg-status-success-solid text-status-on-solid hover:bg-status-success-solid">
        Closed
      </Badge>
    );
  }
  if (row.status === ConsignmentReceivingStatus.CLOSED_WITH_EXCEPTIONS) {
    return <Badge variant="destructive">Closed with exceptions</Badge>;
  }
  return <Badge variant="outline">Open</Badge>;
}

function ArrivalsCell({ arrived, total }: Pick<IncomingConsignmentRow, 'arrived' | 'total'>) {
  const complete = total > 0 && arrived === total;
  return (
    <StackedCell
      lines={[
        {
          label: 'Arrived',
          value: (
            <span className={complete ? 'text-status-success' : undefined}>
              {arrived} of {total}
            </span>
          ),
          strong: true,
        },
        !complete && total > 0 ? { label: 'Pending', value: total - arrived } : null,
      ]}
    />
  );
}

/**
 * Columns: Consignment (code), Dispatch (From, Date), Arrivals (Arrived, Pending), Status, Action.
 */
export function useIncomingConsignmentColumns() {
  const navigate = useNavigate();
  return useMemo<VxColumnDef<IncomingConsignmentRow>[]>(
    () => [
      {
        id: 'code',
        header: 'Consignment',
        enableSorting: false,
        cell: ({ row }) => <span className="font-medium">{row.original.code}</span>,
      },
      {
        id: 'dispatch',
        header: 'Dispatch',
        enableSorting: false,
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'From', value: row.original.sourceName, strong: true },
              { label: 'Date', value: formatDate(row.original.consignmentDate) },
            ]}
          />
        ),
      },
      {
        id: 'progress',
        header: 'Arrivals',
        enableSorting: false,
        cell: ({ row }) => (
          <ArrivalsCell arrived={row.original.arrived} total={row.original.total} />
        ),
      },
      {
        id: 'status',
        header: 'Status',
        enableSorting: false,
        cell: ({ row }) => statusBadge(row.original),
      },
      {
        id: 'actions',
        header: 'Action',
        enableSorting: false,
        cell: ({ row }) => {
          const open = row.original.status === ConsignmentReceivingStatus.OPEN;
          return (
            <Button
              size="sm"
              variant={open ? 'default' : 'outline'}
              onClick={() => navigate(`/parcels/consignments/${row.original.id}/receive`)}
            >
              {open ? 'Receive' : 'View'}
            </Button>
          );
        },
      },
    ],
    [navigate],
  );
}
