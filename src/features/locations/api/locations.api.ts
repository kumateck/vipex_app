import { api } from '@/services/api';
import {
  buildServerPaginationParams,
  invalidateEntityListTag,
  provideEntityListTags,
  type ServerListResponse,
} from '@/services/rtk-query';
import { useAuthStore } from '@/stores/auth-store';
import type {
  Location,
  LocationCreatePayload,
  LocationListQuery,
  LocationMutationInput,
  LocationUpdatePayload,
} from '../types/location.types';
import { toCreateLocationPayload, toUpdateLocationPayload } from '../utils/location-payload';

export interface LocationOption {
  id: string;
  name: string;
  telephone?: string | null;
  branchId: string;
  canSend: boolean;
  canReceive: boolean;
  usePickupQueue?: boolean;
}

export const locationsApi = api.injectEndpoints({
  endpoints: (builder) => ({
    listLocations: builder.query<ServerListResponse<Location>, LocationListQuery | void>({
      query: (query) => ({
        url: '/locations/',
        params: buildServerPaginationParams(query),
      }),
      providesTags: (result) => provideEntityListTags('Locations', result),
    }),

    getLocation: builder.query<Location, string>({
      query: (id) => ({ url: `/locations/${id}` }),
      providesTags: (_result, _err, id) => [{ type: 'Locations', id }],
    }),

    listLocationOptions: builder.query<
      LocationOption[],
      {
        companyId?: string | null;
        branchId?: string | null;
        search?: string;
        canSend?: boolean;
        canReceive?: boolean;
        usePickupQueue?: boolean;
        includeDeleted?: boolean;
      } | void
    >({
      query: (params) => ({
        url: '/locations/options',
        params: params ?? undefined,
      }),
      providesTags: [{ type: 'Locations', id: 'OPTIONS' }],
    }),

    updateLocation: builder.mutation<{ id: string }, { id: string; body: LocationMutationInput }>({
      query: ({ id, body }) => ({
        url: `/locations/${id}`,
        method: 'PATCH',
        body: toUpdateLocationPayload(body) satisfies LocationUpdatePayload,
      }),
      invalidatesTags: (_result, _err, { id }) => [
        { type: 'Locations', id },
        { type: 'Locations', id: 'OPTIONS' },
        ...invalidateEntityListTag('Locations'),
      ],
    }),

    createLocation: builder.mutation<{ id: string }, LocationMutationInput>({
      query: (body) => {
        const user = useAuthStore.getState().user;
        if (!user?.company?.id || !user?.id) throw new Error('Not authenticated');
        return {
          url: '/locations/',
          method: 'POST',
          body: toCreateLocationPayload(body, {
            companyId: user.company.id,
            createdBy: user.id,
          }) satisfies LocationCreatePayload,
        };
      },
      invalidatesTags: [
        ...invalidateEntityListTag('Locations'),
        { type: 'Locations', id: 'OPTIONS' },
      ],
    }),

    deleteLocation: builder.mutation<void, string>({
      query: (id) => ({
        url: `/locations/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _err, id) => [
        { type: 'Locations', id },
        { type: 'Locations', id: 'OPTIONS' },
        ...invalidateEntityListTag('Locations'),
      ],
    }),
  }),
});

export const {
  useListLocationsQuery,
  useGetLocationQuery,
  useListLocationOptionsQuery,
  useUpdateLocationMutation,
  useCreateLocationMutation,
  useDeleteLocationMutation,
} = locationsApi;
