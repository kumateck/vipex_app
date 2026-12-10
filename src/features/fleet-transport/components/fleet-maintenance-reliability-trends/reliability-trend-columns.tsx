import { StackedCell, type VxColumnDef } from '@/shared/datatable';
import { fmtNumber } from '../../utils/fleet-format';

export interface TrendRow {
  rowId: string;
  name: string;
  failures: number;
  totalDowntimeMinutes: number;
  mtbfHours: number | null;
  mttrMinutes: number | null;
}

export interface ForecastRow {
  month: string;
  projectedFailures: number;
  projectedDowntimeMinutes: number;
  projectedMttrMinutes: number | null;
}

/** Failure, downtime and MTBF/MTTR columns for one trend breakdown. */
export function trendColumns(nameHeader: string): VxColumnDef<TrendRow>[] {
  return [
    { id: 'name', accessorKey: 'name', header: nameHeader, enableHiding: false },
    {
      id: 'failures',
      accessorKey: 'failures',
      header: 'Failures',
      cell: ({ row }) => (
        <StackedCell
          lines={[
            { label: 'Failures', value: row.original.failures, strong: true },
            { label: 'Downtime', value: `${fmtNumber(row.original.totalDowntimeMinutes)} min` },
          ]}
        />
      ),
    },
    {
      id: 'reliability',
      accessorKey: 'mtbfHours',
      header: 'Reliability',
      cell: ({ row }) => (
        <StackedCell
          lines={[
            { label: 'MTBF', value: `${fmtNumber(row.original.mtbfHours)} h` },
            { label: 'MTTR', value: `${fmtNumber(row.original.mttrMinutes)} min` },
          ]}
        />
      ),
    },
  ];
}

export const FORECAST_COLUMNS: VxColumnDef<ForecastRow>[] = [
  { id: 'month', accessorKey: 'month', header: 'Month', enableHiding: false },
  {
    id: 'projected',
    accessorKey: 'projectedFailures',
    header: 'Projected',
    cell: ({ row }) => (
      <StackedCell
        lines={[
          { label: 'Failures', value: fmtNumber(row.original.projectedFailures), strong: true },
          { label: 'Downtime', value: `${fmtNumber(row.original.projectedDowntimeMinutes)} min` },
          { label: 'MTTR', value: `${fmtNumber(row.original.projectedMttrMinutes)} min` },
        ]}
      />
    ),
  },
];
