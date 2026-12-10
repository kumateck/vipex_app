import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useAuthStore } from '@/stores/auth-store';
import { useListBranchOptionsQuery } from '@/features/branches';
import { useListRoleOptionsQuery } from '@/features/rbac';
import { useListLocationOptionsQuery } from '@/features/locations';
import { sanitizeNumber, sanitizeString } from '@/lib/utils';
import { BranchType, UserType } from '@/db/schemas/enums';
import { userFormSchema, type UserFormValues } from '../schemas/user-form.schema';
import type { User } from '../types/user.types';
import { useUserFormOptions } from './use-user-form-options';

/** User create/edit form: scoping by the signed-in user, option loading and field resets. */
export function useUserForm(mode: 'create' | 'edit', initialData?: Partial<User>) {
  const authUser = useAuthStore((state) => state.user);
  const companyId = authUser?.company?.id ?? null;
  const effectiveCompanyId = companyId ?? initialData?.companyId ?? null;
  const actorBranchId = authUser?.branch?.id ?? null;
  const actorBranchType = authUser?.branch?.type ?? null;
  const actorLocationId = authUser?.locationId ?? null;
  const isHeadOfficeActor = actorBranchType === BranchType.HEADOFFICE;
  const isLocationManagerActor = !isHeadOfficeActor && !!actorLocationId;
  const isBranchManagerActor = !isHeadOfficeActor && !actorLocationId;

  const { currentData: branchesData = [], isLoading: isLoadingBranches } =
    useListBranchOptionsQuery({ companyId: effectiveCompanyId }, { skip: !effectiveCompanyId });
  const { currentData: rolesData = [], isLoading: isLoadingRoles } = useListRoleOptionsQuery(
    { companyId: effectiveCompanyId },
    { skip: !effectiveCompanyId },
  );

  // FIX: Guard reset until both branches and roles have finished loading
  const isLoadingOptions = isLoadingBranches || isLoadingRoles;

  const {
    control,
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<UserFormValues>({
    resolver: zodResolver(userFormSchema),
    defaultValues: {
      fullname: '',
      telephone: '',
      email: '',
      status: 1,
      roleId: '',
      branchId: '',
      locationId: '',
      userType: UserType.STAFF,
      cashierType: null,
    },
    mode: 'onSubmit',
  });

  const selectedBranchId = watch('branchId');
  const selectedLocationId = watch('locationId');
  const selectedUserType = sanitizeNumber(watch('userType'));
  const isCashierUserType = selectedUserType === UserType.CASHIER;
  const effectiveBranchId = selectedBranchId || actorBranchId || '';
  const {
    currentData: locationOptions = [],
    isLoading: isLoadingLocations,
    isFetching: isFetchingLocations,
  } = useListLocationOptionsQuery(
    {
      companyId: effectiveCompanyId,
      branchId: effectiveBranchId || null,
    },
    { skip: !effectiveCompanyId || !effectiveBranchId },
  );

  const options = useUserFormOptions({
    mode,
    initialData,
    branchesData,
    rolesData,
    locationOptions,
    actorBranchId,
    isHeadOfficeActor,
    selectedBranchId,
  });
  const { locationOptionsWithCurrent } = options;

  // FIX: Keyed on initialData?.id (stable identifier) + isLoadingOptions so this effect:
  //  - Re-runs immediately when switching between users (id changes, options already cached)
  //  - Re-runs once options finish loading on first open / page refresh
  //  - Never gets stuck due to stale whole-object reference comparisons
  useEffect(() => {
    if (mode === 'edit' && initialData) {
      // Still wait if options are genuinely loading (first open / hard refresh)
      if (isLoadingOptions) return;

      reset({
        fullname: initialData.fullname ?? '',
        telephone: initialData.telephone ?? '',
        email: initialData.email ?? '',
        status: sanitizeNumber(initialData.status ?? 1),
        roleId: sanitizeString(initialData.roleId),
        branchId: sanitizeString(initialData.branchId),
        locationId: sanitizeString(initialData.locationId),
        userType: sanitizeNumber(initialData.userType),
        cashierType:
          initialData.cashierType !== null && initialData.cashierType !== undefined
            ? sanitizeNumber(initialData.cashierType)
            : null,
      });
      return;
    }

    // Create mode
    reset({
      fullname: '',
      telephone: '',
      email: '',
      status: 1,
      roleId: '',
      branchId: isHeadOfficeActor ? '' : (actorBranchId ?? ''),
      locationId: isLocationManagerActor ? (actorLocationId ?? '') : '',
      userType: UserType.STAFF,
      cashierType: null,
    });
  }, [
    actorBranchId,
    actorLocationId,
    initialData?.id, // FIX: stable ID instead of whole object — fires on user switch
    isHeadOfficeActor,
    isLocationManagerActor,
    isLoadingOptions, // FIX: fires once options finish loading on first open
    mode,
    reset,
  ]);

  useEffect(() => {
    if (selectedUserType === UserType.CASHIER) return;
    setValue('cashierType', null, { shouldValidate: false, shouldDirty: true });
  }, [selectedUserType, setValue]);

  useEffect(() => {
    if (mode !== 'create') return;
    if (isLocationManagerActor) return;
    setValue('locationId', '', { shouldValidate: false });
  }, [mode, isLocationManagerActor, selectedBranchId, setValue]);

  useEffect(() => {
    if (!selectedBranchId) return;

    if (mode === 'create' && isLocationManagerActor) {
      setValue('locationId', actorLocationId ?? '', { shouldValidate: true });
      return;
    }

    // FIX: Bail out early while locations are still fetching to prevent
    // the "hasCurrentLocation" check from incorrectly clearing locationId
    // before the options list has been populated.
    if (isLoadingLocations || isFetchingLocations) return;

    const isHydratingEditLocation =
      mode === 'edit' && !!selectedLocationId && locationOptions.length === 0;

    if (isHydratingEditLocation) {
      return;
    }

    const hasCurrentLocation = locationOptionsWithCurrent.some(
      (location) => location.id === selectedLocationId,
    );
    if (!hasCurrentLocation) {
      setValue('locationId', '', { shouldValidate: false });
    }
  }, [
    actorLocationId,
    isFetchingLocations,
    isLoadingLocations,
    isLocationManagerActor,
    locationOptionsWithCurrent,
    mode,
    selectedBranchId,
    selectedLocationId,
    setValue,
  ]);

  return {
    form: { control, register, handleSubmit, errors },
    options,
    isLoadingRoles,
    isLoadingBranches,
    isBranchManagerActor,
    isLocationManagerActor,
    effectiveBranchId,
    isCashierUserType,
  };
}
