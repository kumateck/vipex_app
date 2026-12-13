import { useMemo } from 'react';
import { ClientDataTable, ServerDataTable, pageMetaFromServer } from '@/shared/datatable';
import { useAuditEvidenceColumns } from '../../hooks/use-audit-evidence-columns';
import type { AuditEvidenceState } from '../../hooks/use-audit-evidence';
import type { AuditEvidenceRow } from '../../types/audit-evidence.types';

const NONE: AuditEvidenceRow[] = [];
const PAGE_SIZES = [25, 50, 100] as const;

/** The loaded register: paged on the server, except the trial balance (every account at once). */
export function AuditEvidenceTable({ state }: { state: AuditEvidenceState }) {
  const { applied, appliedDefinition, result } = state;
  const rows = result.currentData?.data ?? NONE;
  const columns = useAuditEvidenceColumns(applied?.report);
  // Registers have no common ID field, so rows are keyed by their position on the page.
  const getRowId = useMemo(() => {
    const index = new Map(rows.map((row, position) => [row, String(position)]));
    return (row: AuditEvidenceRow) => index.get(row) ?? '';
  }, [rows]);
  if (!applied || !appliedDefinition) return null;
  const common = {
    label: appliedDefinition.label,
    tableId: `audit-evidence-${applied.report}`,
    columns,
    getRowId,
    columnToggle: true,
    className: 'min-h-72! max-md:max-h-[65svh] [&_[data-slot=table-container]]:overscroll-y-auto',
    emptyTitle: 'No records for this period and filter',
    loading: result.isFetching && !result.currentData,
    refreshing: result.isFetching && Boolean(result.currentData),
  };
  if (!appliedDefinition.paged) {
    return <ClientDataTable {...common} rows={rows} initialPageSize={50} pageSizes={PAGE_SIZES} />;
  }
  const requested = { page: applied.page ?? 1, pageSize: applied.pageSize ?? 50 };
  const meta = pageMetaFromServer(result.currentData?.meta, requested, rows.length);
  return (
    <ServerDataTable
      {...common}
      rows={rows}
      page={requested.page}
      pageSize={requested.pageSize}
      pageSizes={PAGE_SIZES}
      totalRows={meta.totalRows}
      onPageChange={(page) => state.setPage(page)}
      onPageSizeChange={(pageSize) => state.setPage(1, pageSize)}
    />
  );
}
