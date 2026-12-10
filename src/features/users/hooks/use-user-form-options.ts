import { useMemo } from 'react';
import { BranchType } from '@/db/schemas/enums';
import { sanitizeNumber } from '@/lib/utils';
import {
  CASHIER_TYPE_LABELS,
  CASHIER_TYPES,
  USER_TYPE_LABELS,
  USER_TYPES,
} from '@/shared/access/constants';
import type { BranchOption } from '@/features/branches/api/branches.api';
import type { LocationOption } from '@/features/locations/api/locations.api';
import type { User } from '../types/user.types';

interface UserFormOptionsInput {
  mode: 'create' | 'edit';
  initialData?: Partial<User>;
  branchesData: BranchOption[];
  rolesData: { id: string; name: string }[];
  locationOptions: LocationOption[];
  actorBranchId: string | null;
  isHeadOfficeActor: boolean;
  selectedBranchId: string;
}

/**
 * Select options for the user form, scoped to the signed-in user's branch and keeping the
 * edited user's current branch, role, location and types even when they are not in the lists.
 */
export function useUserFormOptions({
  mode,
  initialData,
  branchesData,
  rolesData,
  locationOptions,
  actorBranchId,
  isHeadOfficeActor,
  selectedBranchId,
}: UserFormOptionsInput) {
  const branchOptions = useMemo(() => {
    const scoped = branchesData.filter((branch) => {
      if (isHeadOfficeActor) return true;
      return branch.id === actorBranchId;
    });

    if (
      mode === 'edit' &&
      initialData?.branchId &&
      !scoped.some((branch) => branch.id === initialData.branchId)
    ) {
      return [
        ...scoped,
        {
          id: initialData.branchId,
          name: initialData.branchName ?? 'Current branch',
          type: BranchType.AGENCY,
        },
      ];
    }

    return scoped;
  }, [
    actorBranchId,
    branchesData,
    initialData?.branchId,
    initialData?.branchName,
    isHeadOfficeActor,
    mode,
  ]);

  const roleOptions = useMemo(() => {
    const scoped = rolesData;
    if (
      mode === 'edit' &&
      initialData?.roleId &&
      !scoped.some((role) => role.id === initialData.roleId)
    ) {
      return [
        ...scoped,
        {
          id: initialData.roleId,
          name: initialData.roleName ?? 'Current role',
        },
      ];
    }
    return scoped;
  }, [initialData?.roleId, initialData?.roleName, mode, rolesData]);

  const locationOptionsWithCurrent = useMemo(() => {
    if (
      mode === 'edit' &&
      initialData?.locationId &&
      !locationOptions.some((location) => location.id === initialData.locationId)
    ) {
      return [
        ...locationOptions,
        {
          id: initialData.locationId,
          name: initialData.locationName ?? 'Current location',
          branchId: selectedBranchId || initialData.branchId || '',
        },
      ];
    }
    return locationOptions;
  }, [
    initialData?.branchId,
    initialData?.locationId,
    initialData?.locationName,
    locationOptions,
    mode,
    selectedBranchId,
  ]);

  const userTypeOptions = useMemo(() => {
    const options = USER_TYPES.map((type) => ({
      value: type,
      label: USER_TYPE_LABELS[type],
    }));

    const currentUserType = sanitizeNumber(initialData?.userType);
    if (
      mode === 'edit' &&
      currentUserType !== null &&
      currentUserType !== undefined &&
      !USER_TYPES.includes(currentUserType)
    ) {
      options.push({
        value: currentUserType,
        label: `Unknown (${currentUserType})`,
      });
    }

    return options;
  }, [initialData?.userType, mode]);

  const cashierTypeOptions = useMemo(() => {
    const options = CASHIER_TYPES.map((type) => ({
      value: type,
      label: CASHIER_TYPE_LABELS[type],
    }));

    const currentCashierType = initialData?.cashierType;
    if (
      mode === 'edit' &&
      currentCashierType !== null &&
      currentCashierType !== undefined &&
      !CASHIER_TYPES.includes(currentCashierType)
    ) {
      options.push({
        value: currentCashierType,
        label: `Unknown (${currentCashierType})`,
      });
    }

    return options;
  }, [initialData?.cashierType, mode]);

  return {
    branchOptions,
    roleOptions,
    locationOptionsWithCurrent,
    userTypeOptions,
    cashierTypeOptions,
  };
}
