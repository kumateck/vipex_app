import { useMemo } from 'react';
import { StackedCell, type VxColumnDef } from '@/shared/datatable';
import { numericColumns } from '../../components/printable-report-layout';
import type { ReportSection } from '../types/reports-center.types';
import { planReportColumns, reportSortValue, type ReportTableRow } from '../utils/report-table';

/**
 * Columns for one report section: single columns show the cell text; groups show labelled lines
 * (`StackedCell`) and sort by their first line. Amounts and counts sort as numbers, and single
 * columns made only of numbers are right-aligned.
 */
export function useReportSectionColumns(
  section: Pick<ReportSection, 'headers' | 'groups' | 'rows'>,
) {
  const { headers, groups, rows } = section;
  const numeric = useMemo(() => numericColumns({ headers, rows }), [headers, rows]);
  return useMemo<VxColumnDef<ReportTableRow>[]>(
    () =>
      planReportColumns(headers, groups).map((plan) => {
        const first = plan.fields[0] ?? 0;
        return {
          id: plan.id,
          header: plan.header,
          meta: !plan.grouped && numeric[first] ? { align: 'right' as const } : undefined,
          accessorFn: (row: ReportTableRow) => reportSortValue(row.cells[first]),
          cell: ({ row }) =>
            plan.grouped ? (
              <StackedCell
                lines={plan.fields.map((field, index) => ({
                  label: headers[field] ?? '',
                  value: row.original.cells[field],
                  strong: index === 0,
                }))}
              />
            ) : (
              <span className="whitespace-nowrap">{row.original.cells[first] ?? '-'}</span>
            ),
        };
      }),
    [groups, headers, numeric],
  );
}
