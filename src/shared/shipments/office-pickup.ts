import { ParcelStatus } from '@/db/schemas/enums';

export const OFFICE_PICKUP_STATUSES = [
  ParcelStatus.ARRIVED_AT_DESTINATION,
  ParcelStatus.CUSTOMER_CONTACTED,
  ParcelStatus.AWAITING_PICKUP,
];

export function isOfficePickupStatus(status: number) {
  return OFFICE_PICKUP_STATUSES.includes(status);
}
