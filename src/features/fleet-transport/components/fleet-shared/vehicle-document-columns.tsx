import { StackedCell, tableDateTime, type VxColumnDef } from '@/shared/datatable';
import type { FleetVehicleDocument } from '../../api/fleet-transport.api';
import { expiryDueText } from '../../utils/fleet-labels';

/** Vehicle document columns shared by the documents list and the vehicle detail page. */
export const VEHICLE_DOCUMENT_COLUMNS: VxColumnDef<FleetVehicleDocument>[] = [
  {
    id: 'document',
    accessorKey: 'documentType',
    header: 'Document',
    enableHiding: false,
    cell: ({ row }) => (
      <StackedCell
        lines={[
          { label: 'Type', value: row.original.documentType, strong: true },
          { label: 'Number', value: row.original.documentNumber },
          { label: 'Issuer', value: row.original.issuer },
        ]}
      />
    ),
  },
  {
    id: 'validity',
    accessorKey: 'expiresAt',
    header: 'Validity',
    cell: ({ row }) => (
      <StackedCell
        className="min-w-44"
        lines={[
          { label: 'Issued', value: tableDateTime(row.original.issuedAt) },
          { label: 'Expires', value: tableDateTime(row.original.expiresAt), strong: true },
          { label: 'Status', value: expiryDueText(row.original.expiresAt) },
        ]}
      />
    ),
  },
  { id: 'note', header: 'Note', cell: ({ row }) => row.original.note ?? '-' },
  {
    id: 'file',
    header: 'File',
    enableSorting: false,
    cell: ({ row }) =>
      row.original.fileUrl ? (
        <a
          className="text-primary underline"
          href={row.original.fileUrl}
          target="_blank"
          rel="noreferrer"
        >
          Open file
        </a>
      ) : (
        '-'
      ),
  },
];
