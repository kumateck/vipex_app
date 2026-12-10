import { apiRequest } from '@mobile/lib/api';
import type { CustomerLookupResult } from '@mobile/types/booking';

export async function updateCustomer(
  accessToken: string,
  input: {
    id: string;
    fullname?: string;
    telephone?: string | null;
    telephone2?: string | null;
    address?: string | null;
    email?: string | null;
  },
): Promise<{ id: string }> {
  const { id, ...body } = input;
  return apiRequest<{ id: string }>({
    path: `/customers/${id}`,
    method: 'PATCH',
    token: accessToken,
    body,
  });
}

export async function findCustomersByTelephone(
  accessToken: string,
  input: { telephone: string; limit?: number },
): Promise<CustomerLookupResult[]> {
  const payload = await apiRequest<unknown>({
    path: `/customers/lookup/booking-by-telephone/${encodeURIComponent(input.telephone)}`,
    token: accessToken,
    query: { limit: input.limit ?? 10 },
  });
  const candidate =
    typeof payload === 'object' && payload !== null && 'data' in payload
      ? (payload as { data?: unknown }).data
      : payload;
  return Array.isArray(candidate) ? (candidate as CustomerLookupResult[]) : [];
}

export async function createCustomer(
  accessToken: string,
  input: { fullname: string; telephone: string; telephone2?: string | null },
): Promise<{ id: string }> {
  return apiRequest<{ id: string }>({
    path: '/customers',
    method: 'POST',
    token: accessToken,
    body: input,
  });
}

export async function resolveSecondReceiver(
  accessToken: string,
  input: { fullname: string; telephone: string },
): Promise<{ id: string }> {
  return apiRequest<{ id: string }>({
    path: '/customers/resolve-second-receiver',
    method: 'POST',
    token: accessToken,
    body: input,
  });
}
