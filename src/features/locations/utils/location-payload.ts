import type {
  LocationCreatePayload,
  LocationMutationInput,
  LocationUpdatePayload,
} from '../types/location.types';
import { toOptionalString } from '@/lib/optional-fields';

export function toCreateLocationPayload(
  input: LocationMutationInput,
  context: { companyId: string; createdBy: string },
): LocationCreatePayload {
  const branchId = toOptionalString(input.branchId);
  if (!branchId) {
    throw new Error('Branch is required to create a location');
  }

  return {
    name: input.name.trim(),
    ...(input.locationCode?.trim()
      ? { locationCode: input.locationCode.trim().toUpperCase() }
      : {}),
    ...(input.telephone !== undefined ? { telephone: input.telephone?.trim() || null } : {}),
    canSend: input.canSend ?? true,
    canReceive: input.canReceive ?? true,
    ...(input.usePickupQueue !== undefined ? { usePickupQueue: input.usePickupQueue } : {}),
    branchId,
    companyId: context.companyId,
    createdBy: context.createdBy,
  };
}

export function toUpdateLocationPayload(input: LocationMutationInput): LocationUpdatePayload {
  return {
    name: input.name.trim(),
    ...(input.migrateBookingPrefix ? { migrateBookingPrefix: true } : {}),
    ...(input.locationCode?.trim()
      ? { locationCode: input.locationCode.trim().toUpperCase() }
      : {}),
    ...(input.telephone !== undefined ? { telephone: input.telephone?.trim() || null } : {}),
    ...(input.canSend !== undefined ? { canSend: input.canSend } : {}),
    ...(input.canReceive !== undefined ? { canReceive: input.canReceive } : {}),
    ...(input.usePickupQueue !== undefined ? { usePickupQueue: input.usePickupQueue } : {}),
  };
}
