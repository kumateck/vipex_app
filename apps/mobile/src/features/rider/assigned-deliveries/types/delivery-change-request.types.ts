import type { RiderDoorstepRecord } from '@mobile/types/parcels';

export type RiderDeliveryChangeTarget = Pick<
  RiderDoorstepRecord,
  'parcelId' | 'bookingCode' | 'dropoffAddress' | 'deliveryFeePsw'
>;

export type RiderDeliveryChangeInput = {
  requestedDropoffAddress: string;
  additionalDeliveryFeeCedis: string;
  reason: string;
};
