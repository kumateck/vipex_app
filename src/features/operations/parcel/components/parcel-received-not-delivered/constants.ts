import { ParcelStatus } from '@/db/schemas/enums';

/**
 * Every status after a parcel is received at the destination branch and before it is delivered:
 * arrived, contacted, awaiting pickup, home delivery steps (including rider handed over but not yet
 * confirmed) and returned by rider. Delivered, returned, cancelled and disposed parcels are left out.
 */
export const RECEIVED_NOT_DELIVERED_STATUSES = [
  ParcelStatus.ARRIVED_AT_DESTINATION,
  ParcelStatus.CUSTOMER_CONTACTED,
  ParcelStatus.AWAITING_PICKUP,
  ParcelStatus.HOME_DELIVERY_REQUESTED,
  ParcelStatus.ADDRESS_COLLECTED,
  ParcelStatus.DISPATCHED,
  ParcelStatus.RIDER_GIVEN_PARCEL_TO_CUSTOMER,
  ParcelStatus.RETURNED_TO_OFFICE,
] as const;

/** Oldest received first, so the longest-waiting parcels lead the list and the printout. */
export const RECEIVED_NOT_DELIVERED_SORT = [{ field: 'receivedAt', direction: 'asc' as const }];

/** Rows fetched per request when printing the whole list, and the most a printout holds. */
export const PRINT_BATCH_SIZE = 200;
export const PRINT_ROW_LIMIT = 2000;
