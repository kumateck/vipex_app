import type { PaginationRequestDto } from '@/server/types/pagination.types';
import type { SortingState } from './engine';

/** Builds VIPEX's existing list request. No backend contract change. */
export function toPaginationRequest<TFilters = Record<string, unknown>>(args: {
  page: number;
  pageSize: number;
  sorting: SortingState;
  search?: string;
  filters?: TFilters;
}): PaginationRequestDto<TFilters> {
  const search = args.search?.trim();
  return {
    page: args.page,
    pageSize: args.pageSize,
    search: search ? search : undefined,
    sort: args.sorting.map((item) => ({ field: item.id, direction: item.desc ? 'desc' : 'asc' })),
    filters: args.filters,
  };
}
