import { api } from '@/services/api';

export type SetParcelSecondReceiverInput = {
  id: string;
  fullname: string;
  telephone: string;
};

export type SetParcelSecondReceiverResponse = {
  id: string;
  secondReceiverId: string | null;
  changed: boolean;
};

const invalidatesTags = [
  { type: 'Bookings' as const, id: 'LIST' },
  { type: 'Customers' as const, id: 'LIST' },
];

export const parcelSecondReceiverApi = api.injectEndpoints({
  endpoints: (builder) => ({
    lookupParcelSecondReceiver: builder.query<
      { fullname: string | null },
      { id: string; telephone: string }
    >({
      query: ({ id, telephone }) => ({
        url: `/shipments/parcels/${id}/second-receiver/lookup`,
        params: { telephone },
      }),
    }),
    setParcelSecondReceiver: builder.mutation<
      SetParcelSecondReceiverResponse,
      SetParcelSecondReceiverInput
    >({
      query: ({ id, ...body }) => ({
        url: `/shipments/parcels/${id}/second-receiver`,
        method: 'PUT',
        body,
      }),
      invalidatesTags,
    }),
    removeParcelSecondReceiver: builder.mutation<SetParcelSecondReceiverResponse, { id: string }>({
      query: ({ id }) => ({
        url: `/shipments/parcels/${id}/second-receiver`,
        method: 'DELETE',
      }),
      invalidatesTags,
    }),
  }),
});

export const {
  useLazyLookupParcelSecondReceiverQuery,
  useSetParcelSecondReceiverMutation,
  useRemoveParcelSecondReceiverMutation,
} = parcelSecondReceiverApi;
