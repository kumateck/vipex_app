import { getBookingBranchCode } from '@/shared/shipments/booking-reference-format';
import { buildPaginationMeta, normalizePagination } from '@/server/utils/pagination';
import type { PaginatedResponseDto, PaginationRequestDto } from '@/server/types/pagination.types';
import {
  createLocationSvc,
  deleteLocationSvc,
  getLocationSvc,
  listLocationOptionsSvc,
  listLocationsSvc,
  updateLocationSvc,
} from './service';

// Normalize DB row to API DTO
function toLocationDto(l: {
  id: string;
  companyId: string;
  branchId: string;
  branch: { id: string | null; name: string | null } | null;
  name: string;
  telephone: string | null;
  bookingPrefix: string | null;
  bookingPrefixIssued: boolean;
  canSend: boolean;
  canReceive: boolean;
  usePickupQueue: boolean;
  isDeleted: boolean;
  createdBy: string;
  createdAt: Date | string | null;
  updatedAt: Date | string | null;
}) {
  return {
    id: l.id,
    companyId: l.companyId,
    branchId: l.branchId,
    branch: l.branch?.id && l.branch?.name ? { id: l.branch.id, name: l.branch.name } : null,
    name: l.name,
    branchCode: l.branch?.name ? getBookingBranchCode(l.branch.name) : null,
    bookingPrefix: l.bookingPrefix,
    locationCode: l.bookingPrefix?.slice(1) ?? null,
    bookingPrefixIssued: l.bookingPrefixIssued,
    telephone: l.telephone,
    canSend: l.canSend,
    canReceive: l.canReceive,
    usePickupQueue: l.usePickupQueue,
    isDeleted: !!l.isDeleted,
    createdBy: l.createdBy,
    createdAt:
      l.createdAt && typeof l.createdAt !== 'string'
        ? l.createdAt.toISOString()
        : (l.createdAt ?? null),
    updatedAt:
      l.updatedAt && typeof l.updatedAt !== 'string'
        ? l.updatedAt.toISOString()
        : (l.updatedAt ?? null),
  };
}

export async function listLocationsCtrl(
  q: PaginationRequestDto<{
    companyId?: string | null;
    branchId?: string | null;
    includeDeleted?: boolean | null;
  }>,
): Promise<PaginatedResponseDto<ReturnType<typeof toLocationDto>>> {
  const pagination = normalizePagination(q, { pageSize: 20 });

  const { data, totalRecords } = await listLocationsSvc({
    limit: pagination.pageSize,
    offset: pagination.offset,
    companyId: q.filters?.companyId ?? null,
    branchId: q.filters?.branchId ?? null,
    includeDeleted: q.filters?.includeDeleted ?? null,
    sort: pagination.sort ?? null,
  });

  return {
    data: data.map(toLocationDto),
    meta: buildPaginationMeta({
      totalRecords,
      page: pagination.page,
      pageSize: pagination.pageSize,
    }),
  };
}

export async function getLocationByIdCtrl(id: string) {
  const l = await getLocationSvc(id);
  return toLocationDto(l);
}

export async function listLocationOptionsCtrl(filters: {
  companyId?: string | null;
  branchId?: string | null;
  search?: string | null;
  canSend?: boolean;
  canReceive?: boolean;
  includeDeleted?: boolean | null;
}) {
  const rows = await listLocationOptionsSvc(filters);
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    telephone: row.telephone,
    branchId: row.branchId,
    canSend: row.canSend,
    canReceive: row.canReceive,
    usePickupQueue: row.usePickupQueue,
  }));
}

export async function createLocationCtrl(input: {
  companyId: string;
  branchId: string;
  name: string;
  telephone?: string | null;
  createdBy: string;
}) {
  return createLocationSvc(input);
}

export async function updateLocationCtrl(
  id: string,
  patch: { name?: string; telephone?: string | null },
) {
  return updateLocationSvc(id, patch);
}

export async function deleteLocationCtrl(id: string) {
  return deleteLocationSvc(id);
}
