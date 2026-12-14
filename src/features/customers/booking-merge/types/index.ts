export type { CustomerBookingMergeInput, MergeCustomer } from '@/shared/customers/booking-merge';

export type BookingMergeResult = {
  targetId: string;
  fullname: string;
  telephone: string;
  telephone2: string;
};
