import { ParcelStatus } from '@/db/schemas/enums';

/**
 * Statuses an undone reconciliation case may return a parcel to when the case did not record
 * the earlier status (cases executed before snapshots). Shared by the API and the Undo dialog.
 */
export const RESTORABLE_PARCEL_STATUSES: readonly number[] = [
  ParcelStatus.CREATED,
  ParcelStatus.PROCESSED,
  ParcelStatus.IN_TRANSIT,
  ParcelStatus.ARRIVED_AT_DESTINATION,
  ParcelStatus.CUSTOMER_CONTACTED,
  ParcelStatus.AWAITING_PICKUP,
  ParcelStatus.HOME_DELIVERY_REQUESTED,
  ParcelStatus.ADDRESS_COLLECTED,
  ParcelStatus.RETURNED_TO_OFFICE,
  ParcelStatus.DISCREPANCY,
];
