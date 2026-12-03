import { PermissionKeys } from '@/shared/permissions/constants';

export const PICKUP_QUEUE_REALTIME_PERMISSIONS = [
  PermissionKeys.CanCreatePickupQueue,
  PermissionKeys.CanReadSenderPickupQueue,
  PermissionKeys.CanReadReceiverPickupQueue,
  PermissionKeys.CanReadShelfPickerUpdate,
  PermissionKeys.CanCompleteOfficePickup,
  PermissionKeys.CanCreateReceiverPayments,
] as const;

export function canReceivePickupQueueUpdates(permissions: readonly string[] = []) {
  return PICKUP_QUEUE_REALTIME_PERMISSIONS.some((permission) => permissions.includes(permission));
}
