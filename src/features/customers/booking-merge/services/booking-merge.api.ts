import { api } from '@/services/api';
import type { BookingMergeResult, CustomerBookingMergeInput, MergeCustomer } from '../types';

const bookingMergeApi = api.injectEndpoints({
  endpoints: (builder) => ({
    findBookingMergeCustomers: builder.query<MergeCustomer[], string>({
      query: (telephone) => ({ url: '/customers/booking-merges/customers', params: { telephone } }),
    }),
    mergeBookingCustomers: builder.mutation<BookingMergeResult, CustomerBookingMergeInput>({
      query: (body) => ({ url: '/customers/booking-merges', method: 'POST', body }),
      invalidatesTags: (_result, error) => (error ? [] : ['Customers', 'Bookings']),
    }),
  }),
});

export const { useLazyFindBookingMergeCustomersQuery, useMergeBookingCustomersMutation } =
  bookingMergeApi;
