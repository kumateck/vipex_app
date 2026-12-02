import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth-store';
import { useListBranchOptionsQuery } from '@/features/branches';
import { normalizeOptionalFields } from '@/lib/optional-fields';
import { createLocationSchema, editLocationSchema } from '../schemas/location-form.schema';
import type { LocationFormProps, LocationFormValues } from '../types/location-form.types';

export function useLocationForm({ mode, initialData, onSubmit }: LocationFormProps) {
  const navigate = useNavigate();
  const schema = mode === 'create' ? createLocationSchema : editLocationSchema;
  const companyId = useAuthStore((state) => state.user?.company?.id ?? null);
  const { data: branchesData, isLoading: isLoadingBranches } = useListBranchOptionsQuery(
    { companyId },
    { skip: mode !== 'create' },
  );

  const {
    control,
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<LocationFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      telephone: '',
      locationCode: '',
      branchId: '',
      canSend: true,
      canReceive: true,
      usePickupQueue: false,
    },
    mode: 'onSubmit',
  });

  useEffect(() => {
    if (mode === 'edit' && initialData) {
      reset({
        name: initialData.name ?? '',
        telephone: initialData.telephone ?? '',
        locationCode: '',
        migrateBookingPrefix: false,
        canSend: initialData.canSend ?? true,
        canReceive: initialData.canReceive ?? true,
        usePickupQueue: initialData.usePickupQueue ?? false,
      });
      return;
    }
    reset({
      name: '',
      telephone: '',
      locationCode: '',
      branchId: '',
      canSend: true,
      canReceive: true,
      usePickupQueue: false,
    });
  }, [initialData, mode, reset]);

  const submit = async (values: LocationFormValues) => {
    if (mode === 'create') {
      const normalized = normalizeOptionalFields(values, ['branchId'] as const);
      await onSubmit({
        name: normalized.name,
        telephone: values.telephone,
        locationCode: values.locationCode,
        branchId: normalized.branchId as string,
        canSend: values.canSend,
        canReceive: values.canReceive,
        usePickupQueue: values.usePickupQueue,
      });
      return;
    }
    await onSubmit({
      name: values.name,
      telephone: values.telephone,
      locationCode: values.locationCode,
      migrateBookingPrefix: values.migrateBookingPrefix,
      canSend: values.canSend,
      canReceive: values.canReceive,
      usePickupQueue: values.usePickupQueue,
    });
  };

  return {
    control,
    register,
    handleSubmit,
    setValue,
    errors,
    submit,
    branchesData,
    isLoadingBranches,
    onCancel: () => navigate('/locations'),
  };
}
