import { api } from '@/services/api';

const queueTags = [{ type: 'Bookings' as const, id: 'LIST' }];

const queueParcelActionsApi = api.injectEndpoints({
  endpoints: (builder) => ({
    setPickupQueueHold: builder.mutation<
      { id: string; holdComment: string | null },
      { id: string; comment: string | null }
    >({
      query: ({ id, comment }) => ({
        url: `/pickup-queues/${id}/hold`,
        method: 'PATCH',
        body: { comment },
      }),
      invalidatesTags: queueTags,
    }),
    updateQueueShelfPicker: builder.mutation<void, { id: string; userId: string }>({
      query: ({ id, userId }) => ({
        url: `/shipments/parcels/${id}/update-shelf-picker`,
        method: 'POST',
        body: { userId },
      }),
      invalidatesTags: queueTags,
    }),
  }),
});

export const { useSetPickupQueueHoldMutation, useUpdateQueueShelfPickerMutation } =
  queueParcelActionsApi;
