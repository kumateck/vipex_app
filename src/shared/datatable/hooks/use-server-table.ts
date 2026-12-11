import { useCallback, useEffect, useMemo, useState } from 'react';
import type { SortingState } from '../lib/engine';
import { toPaginationRequest } from '../lib/server-request';
import { DEFAULT_PAGE_SIZE } from '../lib/pagination';

/** Search waits this long after the last keystroke before asking the server. */
export const SERVER_SEARCH_DEBOUNCE_MS = 300;

interface Options<TFilters> {
  pageSize?: number;
  sorting?: SortingState;
  filters?: TFilters;
  /**
   * Anything else that changes which rows match, such as a status tab. When it (or the search or
   * filters) changes, the table returns to page 1.
   */
  resetKey?: string;
  /**
   * `debounced` (default) asks the server shortly after typing stops. Use `submit` for searches on
   * expensive endpoints (parcel search runs on the small heavy-read pool with a 20 s cap): the
   * server is asked only on Enter or the Search button, so typing never queues extra queries.
   * Clearing the box applies at once in both modes.
   */
  searchMode?: 'debounced' | 'submit';
}

/** Page, page size, sorting and debounced search for a server-paged list, plus the request. */
export function useServerTable<TFilters = Record<string, unknown>>(
  options: Options<TFilters> = {},
) {
  const {
    pageSize: initialSize = DEFAULT_PAGE_SIZE,
    sorting: initialSorting,
    filters,
    resetKey = '',
    searchMode = 'debounced',
  } = options;
  const [search, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [pageSize, setSize] = useState(initialSize);
  const [sorting, setSort] = useState<SortingState>(initialSorting ?? []);

  useEffect(() => {
    if (searchMode === 'submit') return;
    const timeout = setTimeout(() => setDebouncedSearch(search), SERVER_SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timeout);
  }, [search, searchMode]);

  const setSearch = useCallback(
    (value: string) => {
      setSearchInput(value);
      // An empty box needs no confirmation in submit mode: show the unfiltered list again.
      if (searchMode === 'submit' && !value.trim()) setDebouncedSearch('');
    },
    [searchMode],
  );
  /** Submit mode: send the typed search (Enter or the Search button). */
  const submitSearch = useCallback(() => setDebouncedSearch(search.trim()), [search]);

  const key = `${resetKey}\u0000${debouncedSearch}\u0000${JSON.stringify(filters ?? null)}`;
  const [position, setPosition] = useState({ key, page: 1 });
  // Derived rather than reset in an effect, so the first request after a change asks for page 1.
  const page = position.key === key ? position.page : 1;

  const onPageChange = useCallback((next: number) => setPosition({ key, page: next }), [key]);
  const onPageSizeChange = useCallback(
    (size: number) => {
      setSize(size);
      setPosition({ key, page: 1 });
    },
    [key],
  );
  const onSortingChange = useCallback(
    (next: SortingState) => {
      setSort(next);
      setPosition({ key, page: 1 });
    },
    [key],
  );

  const request = useMemo(
    () => toPaginationRequest({ page, pageSize, sorting, search: debouncedSearch, filters }),
    [page, pageSize, sorting, debouncedSearch, filters],
  );

  return {
    page,
    pageSize,
    sorting,
    search,
    setSearch,
    submitSearch,
    /** Submit mode: the box holds text that has not been searched yet. */
    searchPending: searchMode === 'submit' && search.trim() !== debouncedSearch,
    onPageChange,
    onPageSizeChange,
    onSortingChange,
    /** Pass to the RTK Query hook; a new object only when something changed. */
    request,
  };
}
