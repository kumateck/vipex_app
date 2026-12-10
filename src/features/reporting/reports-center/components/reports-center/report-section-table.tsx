import { memo, useCallback, useMemo } from 'react';
import { ClientDataTable, useClientSearch } from '@/shared/datatable';
import { FilterBar } from '@/shared/layout';
import { useReportSectionColumns } from '../../hooks/use-report-section-columns';
import type { ReportSection } from '../../types/reports-center.types';
import { toReportTableRows, type ReportTableRow } from '../../utils/report-table';

const getRowId = (row: ReportTableRow) => row.id;
const PAGE_SIZES = [10, 20, 50, 100] as const;

/** One report section as a shared table, with a search over every cell of the section. */
export const ReportSectionTable = memo(function ReportSectionTable({
  section,
  tableId,
  loading,
  emptyMessage,
}: {
  section: ReportSection;
  tableId: string;
  loading: boolean;
  emptyMessage: string;
}) {
  const columns = useReportSectionColumns(section);
  const rows = useMemo(() => toReportTableRows(section.rows), [section.rows]);
  const toText = useCallback((row: ReportTableRow) => row.cells.join(' '), []);
  const search = useClientSearch(rows, toText);

  return (
    <section className="space-y-2" aria-label={section.heading}>
      <h2 className="text-sm font-semibold">{section.heading}</h2>
      <ClientDataTable
        label={section.heading}
        tableId={tableId}
        columns={columns}
        getRowId={getRowId}
        rows={search.rows}
        pageSizes={PAGE_SIZES}
        loading={loading && rows.length === 0}
        refreshing={loading && rows.length > 0}
        columnToggle
        emptyTitle={search.searching ? 'No rows match this search' : emptyMessage}
        toolbar={
          rows.length > 0 ? (
            <FilterBar
              search={{
                value: search.search,
                onChange: search.setSearch,
                placeholder: `Search ${section.heading.toLowerCase()}`,
              }}
              active={search.searching}
              onReset={() => search.setSearch('')}
            />
          ) : undefined
        }
      />
    </section>
  );
});
