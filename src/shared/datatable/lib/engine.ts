/**
 * The only module that imports @tanstack/react-table (enforced by ESLint). Everything else in the
 * app uses these features and types, so a future TanStack upgrade touches this folder only.
 */
import {
  columnFilteringFeature,
  columnSizingFeature,
  columnVisibilityFeature,
  createColumnHelper,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  filterFns,
  globalFilteringFeature,
  rowPaginationFeature,
  rowSelectionFeature,
  rowSortingFeature,
  sortFns,
  tableFeatures,
  type Cell,
  type CellContext,
  type Column,
  type ColumnDef,
  type ReactTable,
  type Row,
  type RowData,
} from '@tanstack/react-table';

/** Features every VIPEX table can use. Row models run only when a table is not in manual mode. */
export const vxFeatures = tableFeatures({
  rowSortingFeature,
  columnFilteringFeature,
  globalFilteringFeature,
  rowPaginationFeature,
  rowSelectionFeature,
  columnVisibilityFeature,
  columnSizingFeature,
  sortedRowModel: createSortedRowModel(),
  filteredRowModel: createFilteredRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  sortFns,
  filterFns,
});

export type VxFeatures = typeof vxFeatures;
export type VxRow = RowData;

/**
 * Column definition for VIPEX tables. Same object shape as TanStack 8 (`accessorKey`, `header`,
 * `cell`, `size`, `meta`). Columns of one table hold different value types, so the value
 * parameter defaults to `any`, as in TanStack's own helpers.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type VxColumnDef<TData extends RowData, TValue = any> = ColumnDef<VxFeatures, TData, TValue>;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type VxCellContext<TData extends RowData, TValue = any> = CellContext<
  VxFeatures,
  TData,
  TValue
>;

/** A table instance created with `useTable({ features: vxFeatures, ... })`. */
export type VxTable<TData extends RowData> = ReactTable<VxFeatures, TData>;
export type VxCell<TData extends RowData> = Cell<VxFeatures, TData>;
export type VxColumn<TData extends RowData> = Column<VxFeatures, TData>;
export type VxTableRow<TData extends RowData> = Row<VxFeatures, TData>;

/** Typed column builder: `const column = vxColumns<Parcel>()`, then `column.accessor(...)`. */
export function vxColumns<TData extends RowData>() {
  return createColumnHelper<VxFeatures, TData>();
}

export {
  flexRender,
  useTable,
  type ColumnFiltersState,
  type ColumnVisibilityState as VisibilityState,
  type OnChangeFn,
  type PaginationState,
  type RowSelectionState,
  type SortingState,
  type Updater,
} from '@tanstack/react-table';
