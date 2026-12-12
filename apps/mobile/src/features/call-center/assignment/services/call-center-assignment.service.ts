import { mobileApiGet, mobileApiPost } from '@mobile/lib/api';

export type AssignmentStaff = { id: string; fullname: string; roleName?: string | null };

export const listAssignmentStaff = (token: string) =>
  mobileApiGet<AssignmentStaff[]>({ path: '/shipments/parcels/assignment-staff', token });

export const assignCallCenterParcels = (token: string, parcelIds: string[], userId: string) =>
  mobileApiPost<{ success: boolean; assignedCount: number }>({
    path: '/shipments/parcels/bulk-assign-call-center',
    token,
    body: { parcelIds, userId },
  });
