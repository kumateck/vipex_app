import { api } from '@/services/api';
import type { PaginationMeta } from '@/server/types/pagination.types';
import type { ParcelRow, StaffOption } from '../call-center-assignment-types';

type ListArgs = {
  companyId: string;
  branchId: string;
  locationId: string | null;
  page: number;
  pageSize: number;
  search?: string;
  /** Omitted for All. */
  senderPaid?: boolean;
};

const callCenterAssignmentApi = api.injectEndpoints({
  endpoints: (builder) => ({
    listCallCenterAssignmentParcels: builder.query<
      { data: ParcelRow[]; meta: PaginationMeta },
      ListArgs
    >({
      query: ({ page, pageSize, search, senderPaid }) => ({
        url: '/shipments/parcels/call-center',
        params: { page, pageSize, search, senderPaid },
      }),
      providesTags: [{ type: 'Bookings', id: 'LIST' }],
    }),
    listCallCenterAssignmentStaff: builder.query<
      StaffOption[],
      Pick<ListArgs, 'companyId' | 'branchId' | 'locationId'>
    >({
      query: () => '/shipments/parcels/assignment-staff',
    }),
  }),
});

export const { useListCallCenterAssignmentParcelsQuery, useListCallCenterAssignmentStaffQuery } =
  callCenterAssignmentApi;
