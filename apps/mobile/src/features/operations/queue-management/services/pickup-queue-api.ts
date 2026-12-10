import { apiRequest } from '@mobile/lib/api';
import type { PickupQueueCard } from '@mobile/types/parcels';

export type PickupQueueIssueResult = {
  id: string;
  queueCode?: string;
  smsSent?: boolean;
  smsStatus?: 'sent' | 'failed' | 'existing' | 'not-requested';
  pickupLocationName?: string | null;
  pickupLocationPhone?: string | null;
};

export async function createPickupQueue(
  accessToken: string,
  input: { parcelId: string },
): Promise<PickupQueueIssueResult> {
  return apiRequest<PickupQueueIssueResult>({
    path: '/pickup-queues',
    method: 'POST',
    token: accessToken,
    body: input,
    timeoutMs: 22_000,
  });
}

export async function listPickupQueueCards(
  accessToken: string,
  input: {
    branchId: string;
    paymentBucket?: 'SP' | 'TP';
    todayOnly?: boolean;
    locationId?: string;
  },
): Promise<PickupQueueCard[]> {
  const { branchId, ...query } = input;
  return apiRequest<PickupQueueCard[]>({
    path: `/pickup-queues/branch/${branchId}/cards`,
    token: accessToken,
    query,
  });
}
