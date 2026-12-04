export type SortDirection = 'asc' | 'desc';
type PrimitiveFilterValue = string | number | boolean | null | undefined;

export interface SortField {
  field: string;
  direction: SortDirection;
}

export interface PaginationRequestDto<TFilters = Record<string, PrimitiveFilterValue>> {
  page?: number; // default: 1
  pageSize?: number; // default: 10 or 20
  search?: string; // global search

  sort?: SortField[]; // multiple sort fields

  filters?: TFilters; // strongly typed per endpoint

  dateFrom?: string; // ISO date
  dateTo?: string; // ISO date
}

export interface PaginationMeta {
  totalRecords: number;
  /** True when a search stopped counting at a limit; show the total as "N+". */
  totalRecordsIsLowerBound?: boolean;
  totalPages: number;
  page: number;
  pageSize: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface PaginatedResponseDto<T> {
  data: T[];
  meta: PaginationMeta;
}

export type NormalizedPagination<TFilters = Record<string, PrimitiveFilterValue>> = Required<
  Pick<PaginationRequestDto<TFilters>, 'page' | 'pageSize'>
> &
  Omit<PaginationRequestDto<TFilters>, 'page' | 'pageSize'> & {
    offset: number;
  };
