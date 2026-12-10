import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import {
  useGetCurrentUserProfileQuery,
  useUpdateCurrentUserProfileMutation,
} from '@/features/auth/api';
import { normalizePhoneDigits } from '@/lib/phone';
import { useEntityForm, useFormServerError } from '@/shared/forms';
import { useAuthStore } from '@/stores/auth-store';
import { useSecurityPreferencesStore } from '@/stores/security-preferences-store';
import { EMPTY_PROFILE, PROFILE_FIELD_NAMES, profileFormSchema } from '../utils/profile-form';

/** Own profile: name and telephone (edited after "Edit profile"), account facts, screen timeout. */
export function useProfilePage() {
  const authUser = useAuthStore((state) => state.user);
  const profileQuery = useGetCurrentUserProfileQuery();
  const { data } = profileQuery;
  const [updateProfile] = useUpdateCurrentUserProfileMutation();
  const [isEditing, setIsEditing] = useState(false);

  const values = useMemo(
    () => (data ? { fullname: data.fullname ?? '', telephone: data.telephone ?? '' } : undefined),
    [data],
  );
  const form = useEntityForm({ schema: profileFormSchema, defaultValues: EMPTY_PROFILE, values });
  const { serverError, handleServerError, clearServerError } = useFormServerError(
    form,
    PROFILE_FIELD_NAMES,
    'Failed to update profile',
  );

  const onSubmit = form.handleSubmit(async (formValues) => {
    clearServerError();
    const fullname = formValues.fullname.trim();
    const telephone = normalizePhoneDigits(formValues.telephone);
    // Nothing changed: leave edit mode without a request (Save was disabled before).
    if (fullname === data?.fullname && telephone === data?.telephone) {
      setIsEditing(false);
      return;
    }
    try {
      await updateProfile({ fullname, telephone }).unwrap();
      toast.success('Profile updated');
      setIsEditing(false);
    } catch (error) {
      toast.error(handleServerError(error));
    }
  });

  const cancelEdit = () => {
    form.reset(values ?? EMPTY_PROFILE);
    clearServerError();
    setIsEditing(false);
  };

  const getTimeout = useSecurityPreferencesStore((state) => state.getScreenTimeoutMinutes);
  const setTimeoutMinutes = useSecurityPreferencesStore((state) => state.setScreenTimeoutMinutes);
  const onTimeoutChange = (value: string) => {
    if (!authUser) return;
    const minutes = Number.parseInt(value, 10);
    if (Number.isNaN(minutes)) return;
    setTimeoutMinutes(authUser.id, minutes);
    toast.success('Screen timeout updated');
  };

  const account = {
    email: data?.email ?? authUser?.email ?? '',
    roleName: data?.role?.name ?? authUser?.role?.name ?? '-',
    branchName: data?.branch?.name ?? authUser?.branch?.name ?? '-',
    locationName:
      data?.location?.name ??
      data?.locationName ??
      authUser?.location?.name ??
      authUser?.locationName ??
      'Not assigned',
  };

  return {
    form,
    onSubmit,
    isEditing,
    startEdit: () => setIsEditing(true),
    cancelEdit,
    serverError,
    clearServerError,
    isLoading: profileQuery.isLoading || profileQuery.isFetching,
    loadError: !data ? profileQuery.error : undefined,
    retry: profileQuery.refetch,
    account,
    timeoutMinutes: authUser ? getTimeout(authUser.id) : 0,
    canChangeTimeout: Boolean(authUser),
    onTimeoutChange,
  };
}
