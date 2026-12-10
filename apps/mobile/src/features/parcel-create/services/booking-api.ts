import { apiRequest } from '@mobile/lib/api';
import type {
  BranchOption,
  CreateBookingWithParcelsInput,
  CreateBookingWithParcelsResponse,
  LocationOption,
} from '@mobile/types/booking';

export async function listBranchOptions(
  accessToken: string,
  input: { companyId: string },
): Promise<BranchOption[]> {
  const payload = await apiRequest<unknown>({
    path: '/branches/options',
    token: accessToken,
    query: { companyId: input.companyId },
  });
  return Array.isArray(payload) ? (payload as BranchOption[]) : [];
}

export async function listLocationOptions(
  accessToken: string,
  input: { companyId: string; branchId: string },
): Promise<LocationOption[]> {
  const payload = await apiRequest<unknown>({
    path: '/locations/options',
    token: accessToken,
    query: { companyId: input.companyId, branchId: input.branchId },
  });
  return Array.isArray(payload) ? (payload as LocationOption[]) : [];
}

export async function createBookingWithParcels(
  accessToken: string,
  input: CreateBookingWithParcelsInput,
): Promise<CreateBookingWithParcelsResponse> {
  return apiRequest<CreateBookingWithParcelsResponse>({
    path: '/shipments/bookings/create-with-parcels',
    method: 'POST',
    token: accessToken,
    body: input,
  });
}
