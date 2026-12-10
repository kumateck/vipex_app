import { pageMetaFromServer } from './pagination';

interface ServerTableState {
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
}

interface ListResult<TRow> {
  data?:
    | { data?: TRow[]; meta?: { page?: number; pageSize?: number; totalRecords?: number } }
    | undefined;
  isLoading: boolean;
  isFetching: boolean;
  error?: unknown;
  refetch: () => unknown;
}

const NONE: never[] = [];

/**
 * Props for `ServerDataTable` from `useServerTable` state and an RTK Query result with VIPEX's
 * `{ data, meta }` envelope: rows, paging from `meta`, loading, refreshing, error and retry.
 */
export function serverListProps<TRow>(
  table: ServerTableState,
  result: ListResult<TRow>,
  errorText: string,
) {
  const rows = result.data?.data ?? NONE;
  const meta = pageMetaFromServer(result.data?.meta, table, rows.length);
  return {
    rows,
    page: table.page,
    pageSize: table.pageSize,
    totalRows: meta.totalRows,
    onPageChange: table.onPageChange,
    onPageSizeChange: table.onPageSizeChange,
    loading: result.isLoading,
    refreshing: result.isFetching && !result.isLoading,
    error: result.error ? errorText : null,
    onRetry: () => void result.refetch(),
  };
}
