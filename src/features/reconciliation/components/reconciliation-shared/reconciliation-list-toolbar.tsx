import { FilterBar, FilterSelect, statusOptions, type StatusTone } from '@/shared/layout';
import type { useReconciliationListFilters } from '../../hooks/use-reconciliation-list-filters';

/** Search, status and branch filters for the reconciliation lists. */
export function ReconciliationListToolbar({
  list,
  statusMap,
  searchPlaceholder,
}: {
  list: ReturnType<typeof useReconciliationListFilters>;
  statusMap: Record<number, { label: string; tone: StatusTone }>;
  searchPlaceholder: string;
}) {
  return (
    <FilterBar
      search={{
        value: list.table.search,
        onChange: list.table.setSearch,
        placeholder: searchPlaceholder,
      }}
      active={list.filtered}
      onReset={list.reset}
    >
      <FilterSelect
        label="Status"
        allLabel="All status"
        value={list.status}
        onChange={list.setStatus}
        options={statusOptions(statusMap)}
        className="w-36"
      />
      <FilterSelect
        label="Branch"
        allLabel="All branches"
        value={list.branchId}
        onChange={list.setBranchId}
        options={list.branchOptions}
      />
    </FilterBar>
  );
}
