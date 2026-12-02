import type { ServerListQuery } from '@/services/rtk-query';

export interface Location {
  id: string;
  name: string;
  telephone?: string | null;
  canSend?: boolean;
  canReceive?: boolean;
  usePickupQueue?: boolean;
  branchId: string;
  branchCode?: string | null;
  locationCode?: string | null;
  bookingPrefix?: string | null;
  bookingPrefixIssued?: boolean;
  branch?: {
    id: string;
    name: string;
  } | null;
  companyId: string;
  createdAt?: string;
  updatedAt?: string;
}

export type LocationFilters = {
  companyId?: string | null;
  branchId?: string | null;
  includeDeleted?: boolean | null;
};

export type LocationListQuery = ServerListQuery<LocationFilters>;

export interface LocationMutationInput {
  name: string;
  telephone?: string | null;
  canSend?: boolean;
  canReceive?: boolean;
  usePickupQueue?: boolean;
  branchId?: string;
  locationCode?: string;
  migrateBookingPrefix?: boolean;
}

export interface LocationCreatePayload extends LocationMutationInput {
  companyId: string;
  createdBy: string;
}

export interface LocationUpdatePayload {
  locationCode?: string;
  migrateBookingPrefix?: boolean;
  name: string;
  telephone?: string | null;
  canSend?: boolean;
  canReceive?: boolean;
  usePickupQueue?: boolean;
}
