import type { ReactNode } from 'react';
import type { SortingState, VxColumnDef, VxRow } from './engine';

export interface DataTablePaging {
  /** 1-based. */
  page: number;
  pageSize: number;
  totalRows: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  pageSizes?: readonly number[] | undefined;
}

export interface DataTableSelection<TData> {
  /** Selected row IDs, keyed by `getRowId`, so a selection survives paging, sorting and refetching. */
  selected: ReadonlySet<string>;
  onChange: (selected: Set<string>) => void;
  isSelectable?: (row: TData) => boolean;
}

/** What every table variant accepts, whatever its paging. */
export interface DataTableCommonProps<TData extends VxRow> {
  /** Accessible name of the table, for example "Parcels waiting for pickup". */
  label: string;
  /** Stable key for remembering column choices in this browser, for example "waiting-pickup". */
  tableId?: string | undefined;
  columns: readonly VxColumnDef<TData>[];
  getRowId: (row: TData) => string;
  /** First load: no rows yet. */
  loading?: boolean | undefined;
  /** Refetch while rows are already shown (RTK Query `isFetching`). */
  refreshing?: boolean | undefined;
  error?: string | null | undefined;
  onRetry?: (() => void) | undefined;
  emptyTitle?: string | undefined;
  emptyDescription?: string | undefined;
  selection?: DataTableSelection<TData> | undefined;
  /** Opens a row on click or Enter. Clicks on buttons, links, menus or selected text are ignored. */
  onRowOpen?: ((row: TData) => void) | undefined;
  rowClassName?: ((row: TData) => string | undefined) | undefined;
  /** Search box, filters and actions above the table. */
  toolbar?: ReactNode;
  /** Actions for the selected rows, shown in the toolbar while something is selected. */
  bulkActions?: ReactNode;
  /** Rows shown below the body, such as totals. */
  footer?: ReactNode;
  className?: string | undefined;
  /** Adds a menu for showing and hiding columns (remembered per `tableId`). */
  columnToggle?: boolean | undefined;
  /** CSS height limit, for example "32rem". Rows then scroll under a fixed header. */
  maxHeight?: string | undefined;
  /**
   * Fill the height the page gives the table: rows scroll inside it while the header row and the
   * paging footer stay in view. Takes effect when the table sits directly in a `ListPage` (or a
   * `PageShell` with `fill`) on screens 768 px and wider; elsewhere the table keeps its natural
   * height. On by default for paged tables without `maxHeight`.
   */
  fill?: boolean | undefined;
}

export interface DataTableViewProps<TData extends VxRow> extends DataTableCommonProps<TData> {
  /** Rows to sort and display. With `sliceRows`, all rows; otherwise the current page. */
  rows: readonly TData[];
  sorting: SortingState;
  onSortingChange: (sorting: SortingState) => void;
  /** True when the server already sorted the rows. */
  manualSorting: boolean;
  /** Client paging: cut the sorted rows down to the current page. */
  sliceRows: boolean;
  paging: DataTablePaging | null;
}
