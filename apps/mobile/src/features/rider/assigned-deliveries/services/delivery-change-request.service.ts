import { mobileApiPost } from '@mobile/lib/api';
import type { RiderDeliveryChangeInput } from '../types/delivery-change-request.types';

export function submitRiderDeliveryChange(
  token: string,
  parcelId: string,
  input: RiderDeliveryChangeInput,
) {
  return mobileApiPost<{ id: string }>({
    path: `/deliveries/dd/${parcelId}/change-request`,
    token,
    body: input,
  });
}
