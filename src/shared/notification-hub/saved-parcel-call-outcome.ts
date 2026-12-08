import {
  canSendCallArrivalSms,
  canChangeCallDisposition,
  type CallCenterAttempt,
} from '@/shared/shipments/call-center-attempt';
import { ParcelStatus } from '@/db/schemas/enums';

export type SavedParcelCallOutcome = 'pickup' | 'delivery' | 'follow_up' | 'arrival';

export function getSavedParcelCallOutcome(parcel: {
  status: number;
  callCenterCalledAt?: string | Date | null;
  callCenterAttempt?: CallCenterAttempt | null;
}): SavedParcelCallOutcome | null {
  if (canSendCallArrivalSms(parcel)) return 'arrival';
  if (parcel.callCenterAttempt) {
    const { outcome, result } = parcel.callCenterAttempt;
    if (result !== 'picked' || !canChangeCallDisposition(parcel.status)) return null;
    if (outcome === 'follow_up' && !parcel.callCenterCalledAt) return outcome;
    if (!parcel.callCenterCalledAt) return null;
    if (outcome === 'pickup' && parcel.status === ParcelStatus.AWAITING_PICKUP) return outcome;
    if (outcome === 'delivery' && parcel.status === ParcelStatus.HOME_DELIVERY_REQUESTED)
      return outcome;
    return null;
  }
  if (!parcel.callCenterCalledAt) return null;
  if (parcel.status === ParcelStatus.AWAITING_PICKUP) return 'pickup';
  if (parcel.status === ParcelStatus.HOME_DELIVERY_REQUESTED) return 'delivery';
  if (parcel.status === ParcelStatus.CUSTOMER_CONTACTED) return 'follow_up';
  return null;
}
