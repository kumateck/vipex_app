import { api } from '@/services/api';
import type { ServerListResponse } from '@/services/rtk-query';
import type { SenderReturnRow, SenderReturnView } from '@/shared/shipments/sender-return';

const returnTags = [
  { type: 'Bookings', id: 'LIST' },
  { type: 'Bookings', id: 'SENDER_RETURNS' },
] as const;
const senderReturnsApi = api.injectEndpoints({
  endpoints: (builder) => ({
    listSenderReturns: builder.query<
      ServerListResponse<SenderReturnRow>,
      { view: SenderReturnView; page: number; search: string }
    >({
      query: (params) => ({ url: '/shipments/parcels/sender-returns', params }),
      providesTags: returnTags,
    }),
    receiveSenderReturn: builder.mutation<{ id: string }, { id: string; returnTag: string }>({
      query: ({ id, ...body }) => ({
        url: `/shipments/parcels/${id}/receive-at-source`,
        method: 'POST',
        body,
      }),
      invalidatesTags: (_result, error, { id }) =>
        error ? [] : [...returnTags, { type: 'Bookings', id }],
    }),
    deliverSenderReturn: builder.mutation<
      { id: string },
      {
        id: string;
        senderId: string;
        senderIdentityVerified: true;
        signatureImage: string;
        view: 'pickup' | 'cashier';
        principalPsw: number;
        returnFeePsw: number;
      }
    >({
      query: ({ id, ...body }) => ({
        url: `/shipments/parcels/${id}/deliver-to-sender`,
        method: 'POST',
        body,
      }),
      invalidatesTags: (_result, error, { id }) =>
        error
          ? []
          : [
              ...returnTags,
              { type: 'Bookings', id },
              { type: 'Cashiers', id: 'ACTIVE_SESSION_SUMMARY' },
            ],
    }),
  }),
});

export const {
  useListSenderReturnsQuery,
  useReceiveSenderReturnMutation,
  useDeliverSenderReturnMutation,
} = senderReturnsApi;
