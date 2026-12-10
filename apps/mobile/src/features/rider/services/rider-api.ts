import { apiRequest } from '@mobile/lib/api';
import type { RiderBenchmarkResponse, RiderDoorstepResponse } from '@mobile/types/parcels';

export async function listRiderParcels(
  accessToken: string,
  riderUserId: string,
  mode: 'current' | 'history' = 'current',
): Promise<RiderDoorstepResponse> {
  return apiRequest<RiderDoorstepResponse>({
    path: `/deliveries/dd/rider/${riderUserId}`,
    token: accessToken,
    query: { mode },
  });
}

export async function getRiderBranchBenchmark(
  accessToken: string,
  input: { riderUserId: string; branchId: string },
): Promise<RiderBenchmarkResponse> {
  return apiRequest<RiderBenchmarkResponse>({
    path: `/deliveries/dd/rider/${input.riderUserId}/benchmark`,
    token: accessToken,
    query: { branchId: input.branchId },
  });
}

export async function riderGivenToCustomer(
  accessToken: string,
  input: {
    parcelId: string;
    riderUserId: string;
    signatureImage: string;
    principalAmountCedis?: number;
    deliveryFeeAmountCedis?: number;
  },
): Promise<{ id: string }> {
  return apiRequest<{ id: string }>({
    path: `/deliveries/dd/${input.parcelId}/rider-given`,
    method: 'POST',
    token: accessToken,
    body: {
      riderUserId: input.riderUserId,
      signatureImage: input.signatureImage,
      principalAmountCedis: input.principalAmountCedis,
      deliveryFeeAmountCedis: input.deliveryFeeAmountCedis,
    },
  });
}

export async function riderReturnedToOffice(
  accessToken: string,
  input: { parcelId: string; riderUserId: string },
): Promise<{ id: string }> {
  return apiRequest<{ id: string }>({
    path: `/deliveries/dd/${input.parcelId}/returned`,
    method: 'POST',
    token: accessToken,
    body: {
      riderUserId: input.riderUserId,
    },
  });
}
