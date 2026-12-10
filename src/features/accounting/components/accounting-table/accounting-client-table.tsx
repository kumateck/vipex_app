import { useMemo } from 'react';
import {
  ClientDataTable,
  useClientSearch,
  type ClientDataTableProps,
  type VxColumnDef,
  type VxRow,
} from '@/shared/datatable';
import { FilterBar } from '@/shared/layout';
import { columnSearchText } from './column-search-text';

const PAGE_SIZES = [10, 20, 50] as const;

type Props<TRow extends VxRow> = Omit<
  ClientDataTableProps<TRow>,
  'columns' | 'rows' | 'toolbar'
> & {
  columns: readonly VxColumnDef<TRow>[];
  rows: readonly TRow[];
  /** Placeholder for the search box. */
  searchPlaceholder?: string;
  /** False hides the search box (the old table's `showSearch={false}`). */
  searchable?: boolean;
};

/**
 * Accounting list table: the shared client table with the search box the old tables had, searching
 * the same column values, and the 10/20/50 page sizes.
 */
export function AccountingClientTable<TRow extends VxRow>({
  columns,
  rows,
  searchPlaceholder = 'Search',
  searchable = true,
  emptyTitle,
  ...view
}: Props<TRow>) {
  const toText = useMemo(() => columnSearchText(columns), [columns]);
  const search = useClientSearch(rows, toText);

  return (
    <ClientDataTable
      initialPageSize={10}
      pageSizes={PAGE_SIZES}
      {...view}
      columns={columns}
      rows={search.rows}
      emptyTitle={search.searching ? 'No rows match this search' : emptyTitle}
      toolbar={
        searchable ? (
          <FilterBar
            search={{
              value: search.search,
              onChange: search.setSearch,
              placeholder: searchPlaceholder,
            }}
            active={search.searching}
            onReset={() => search.setSearch('')}
          />
        ) : undefined
      }
    />
  );
}
