import { StackedCell, type VxColumnDef } from '@/shared/datatable';
import type { FleetComplianceKpiTrendsResponse } from '../../api/fleet-transport.api';
import { fmtPct } from '../../utils/fleet-format';

export type IncidentMonth = FleetComplianceKpiTrendsResponse['monthlyIncidents'][number];
export type AckMonth = FleetComplianceKpiTrendsResponse['monthlyPolicyAcks'][number];

export const INCIDENT_MONTH_COLUMNS: VxColumnDef<IncidentMonth>[] = [
  { id: 'month', accessorKey: 'month', header: 'Month', enableHiding: false },
  {
    id: 'count',
    accessorKey: 'total',
    header: 'Incidents',
    cell: ({ row }) => (
      <StackedCell
        lines={[
          { label: 'Total', value: row.original.total, strong: true },
          { label: 'Open', value: row.original.open },
          { label: 'Critical', value: row.original.critical },
        ]}
      />
    ),
  },
  {
    id: 'rates',
    accessorKey: 'openRatePct',
    header: 'Rates',
    cell: ({ row }) => (
      <StackedCell
        lines={[
          { label: 'Open', value: fmtPct(row.original.openRatePct) },
          { label: 'Critical', value: fmtPct(row.original.criticalRatePct) },
          { label: 'Closed <48h', value: fmtPct(row.original.resolvedWithin48hPct) },
        ]}
      />
    ),
  },
];

export const ACK_MONTH_COLUMNS: VxColumnDef<AckMonth>[] = [
  { id: 'month', accessorKey: 'month', header: 'Month', enableHiding: false },
  {
    id: 'count',
    accessorKey: 'total',
    header: 'Acknowledgments',
    cell: ({ row }) => (
      <StackedCell
        lines={[
          { label: 'Total', value: row.original.total, strong: true },
          { label: 'Acknowledged', value: row.original.acknowledged },
          { label: 'Pending', value: row.original.pending },
          { label: 'Revoked', value: row.original.revoked },
        ]}
      />
    ),
  },
  {
    id: 'rates',
    accessorKey: 'acknowledgmentRatePct',
    header: 'Rates',
    cell: ({ row }) => (
      <StackedCell
        lines={[
          { label: 'Ack', value: fmtPct(row.original.acknowledgmentRatePct) },
          { label: 'Pending', value: fmtPct(row.original.pendingRatePct) },
          { label: 'Revoked', value: fmtPct(row.original.revokedRatePct) },
        ]}
      />
    ),
  },
];
