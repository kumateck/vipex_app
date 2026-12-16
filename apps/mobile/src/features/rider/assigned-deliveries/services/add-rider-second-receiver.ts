import { mobileApiPut } from '@mobile/lib/api';
import type { RiderSecondReceiver, RiderSecondReceiverInput } from '../types';

export function addRiderSecondReceiver(
  token: string,
  parcelId: string,
  body: RiderSecondReceiverInput,
) {
  return mobileApiPut<RiderSecondReceiver>({
    path: `/deliveries/dd/${parcelId}/second-receiver`,
    token,
    body,
  });
}
