import { api } from '@/services/api';
import type { ShelfPickerListResponse } from '../shelf-picker-update-types';

type ListArgs = {
  companyId: string;
  branchId: string;
  userId: string;
  page: number;
  pageSize: number;
  search?: string;
};

const shelfPickerListApi = api.injectEndpoints({
  endpoints: (builder) => ({
    listShelfPickerParcels: builder.query<ShelfPickerListResponse, ListArgs>({
      query: ({ page, pageSize, search }) => ({
        url: '/shipments/parcels/shelf-picker',
        params: { page, pageSize, search },
      }),
    }),
  }),
});

export const { useListShelfPickerParcelsQuery } = shelfPickerListApi;
