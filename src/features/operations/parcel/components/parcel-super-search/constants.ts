import type { PaginationMeta } from '@/server/types/pagination.types';
import { DEFAULT_PAGE_SIZE } from '@/shared/datatable';

export const EMPTY_META: PaginationMeta = {
  totalRecords: 0,
  totalPages: 1,
  page: 1,
  pageSize: DEFAULT_PAGE_SIZE,
  hasNextPage: false,
  hasPreviousPage: false,
};

export { PARCEL_STATUS_LABELS } from '@/shared/shipments/parcel-status-labels';
