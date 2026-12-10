import type {
  BulkCallAttemptInput,
  CallCenterAttempt,
} from '@/shared/shipments/call-center-attempt';
import type { ParcelCallNotificationSummary } from '@/shared/notification-hub';
import { mobileApiGet, mobileApiPost } from '@mobile/lib/api';
import { resolveSecondReceiver } from '@mobile/features/customers/services/customers-api';
import type { ParcelSearchRow } from '@mobile/types/parcels';
import type { SaveCallOutcomeInput } from '../types';

type ParcelListResponse = {
  data: ParcelSearchRow[];
  meta?: { totalRecords?: number; totalPages?: number };
};

export function listAssignedCallParcels(
  token: string,
  search: string,
  includeSavedOutcomes: boolean,
) {
  return mobileApiGet<ParcelListResponse>({
    path: '/shipments/parcels/call-center/assigned',
    token,
    query: { page: 1, pageSize: 100, search, includeSavedOutcomes },
  });
}

export function listAddressCollectionParcels(token: string, input: { search: string }) {
  return mobileApiGet<ParcelListResponse>({
    path: '/shipments/parcels/call-center/address-collection',
    token,
    query: { page: 1, pageSize: 50, search: input.search },
  });
}

export async function saveCallOutcome(token: string, input: SaveCallOutcomeInput) {
  let secondReceiverId = input.existingSecondReceiverId;
  if (input.secondReceiver) {
    const customer = await resolveSecondReceiver(token, input.secondReceiver);
    secondReceiverId = customer.id;
  }

  const saved = await mobileApiPost<{
    attempt: CallCenterAttempt;
    notification: ParcelCallNotificationSummary | null;
  }>({
    path: `/shipments/parcels/${input.parcelId}/call-center/contact`,
    token,
    body: {
      outcome: input.outcome,
      callResult: input.callResult,
      responseNote: input.responseNote,
      arrivalAction: input.arrivalAction,
      expectedAttemptId: input.expectedAttemptId,
      sendSms: input.sendSms,
      sendEmail: input.sendEmail,
      ...(input.secondReceiver ? { secondReceiverId } : {}),
    },
  });
  return saved.notification ?? { sentCount: 0, failedCount: 0, failures: [] };
}

export const saveBulkCallOutcome = (token: string, body: BulkCallAttemptInput) =>
  mobileApiPost<{
    updatedCount: number;
    notifications: ParcelCallNotificationSummary & { skippedCount: number };
  }>({
    path: '/shipments/parcels/bulk-call-outcome',
    token,
    body,
  });

export const resendArrivalSms = (token: string, parcelId: string, expectedAttemptId: string) =>
  mobileApiPost<ParcelCallNotificationSummary>({
    path: '/notification-hub/events/parcel-status-call/resend',
    token,
    body: {
      parcelId,
      expectedOutcome: 'arrival',
      expectedAttemptId,
      sendSms: true,
      sendEmail: false,
    },
  });

export const collectDoorstepAddress = (
  token: string,
  input: { parcelId: string; userId: string; dropoffAddress: string; deliveryFeeCedis: string },
) =>
  mobileApiPost<{ id: string }>({
    path: `/deliveries/dd/${input.parcelId}/address-collected`,
    token,
    body: {
      userId: input.userId,
      dropoffAddress: input.dropoffAddress,
      deliveryFeeCedis: input.deliveryFeeCedis,
    },
  });
