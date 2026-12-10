import { useCallback, useEffect, useMemo } from 'react';
import { useWatch } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { useListBranchOptionsQuery } from '@/features/branches';
import { useListLocationOptionsQuery } from '@/features/locations';
import { useUploadImageMutation } from '@/features/uploads/api/uploads.api';
import { useEntityForm, useFormServerError } from '@/shared/forms';
import {
  useCreateEmployeeMutation,
  useGetEmployeeQuery,
  useListDepartmentOptionsQuery,
  useListEmployeeOptionsQuery,
  useListJobTitleOptionsQuery,
  useUpdateEmployeeMutation,
} from '../api/hr.api';
import {
  employeeFormSchema,
  employeeToFormValues,
  emptyEmployee,
  toCreateEmployeePayload,
  toUpdateEmployeePayload,
  type EmployeeFormValues,
} from '../utils/employee-form';
import { placementFields } from '../utils/employee-form-fields';

const LIST_PATH = '/hr/employees';
const FIELD_NAMES = Object.keys(emptyEmployee(false)) as (keyof EmployeeFormValues)[];
const toOptions = (items: readonly { id: string; name: string }[]) =>
  items.map((item) => ({ value: item.id, label: item.name }));

/** Create or edit an employee, including the profile photo upload, as before. */
export function useEmployeeForm() {
  const { id = '' } = useParams<{ id: string }>();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const employeeQuery = useGetEmployeeQuery(id, { skip: !isEditing });
  const values = useMemo(
    () => (employeeQuery.data ? employeeToFormValues(employeeQuery.data) : undefined),
    [employeeQuery.data],
  );
  const form = useEntityForm({
    schema: employeeFormSchema,
    defaultValues: emptyEmployee(isEditing),
    values,
  });
  const branchId = useWatch({ control: form.control, name: 'branchId' });

  // Choosing another branch clears the location, as before (loading a record does not).
  useEffect(() => {
    const subscription = form.watch((_, { name, type }) => {
      if (name === 'branchId' && type === 'change') form.setValue('locationId', '');
    });
    return () => subscription.unsubscribe();
  }, [form]);

  const { data: branches = [] } = useListBranchOptionsQuery();
  const { data: locations = [] } = useListLocationOptionsQuery(
    { branchId: branchId || undefined },
    { skip: !branchId },
  );
  const { data: departments = [] } = useListDepartmentOptionsQuery();
  const { data: jobTitles = [] } = useListJobTitleOptionsQuery();
  const { data: employees = [] } = useListEmployeeOptionsQuery();
  const placement = useMemo(
    () =>
      placementFields({
        branches: toOptions(branches),
        locations: toOptions(locations),
        departments: toOptions(departments),
        jobTitles: toOptions(jobTitles),
        managers: employees
          .filter((option) => option.id !== id)
          .map((option) => ({
            value: option.id,
            label: `${option.displayName} (${option.employeeNumber})`,
          })),
      }),
    [branches, departments, employees, id, jobTitles, locations],
  );

  const [createEmployee] = useCreateEmployeeMutation();
  const [updateEmployee] = useUpdateEmployeeMutation();
  const [uploadImage] = useUploadImageMutation();
  const failure = isEditing ? 'Failed to update employee' : 'Failed to create employee';
  const server = useFormServerError(form, FIELD_NAMES, failure);

  const resolveImage = useCallback(
    async (employeeId: string, value: string) => {
      if (!value) return null;
      if (!value.startsWith('data:')) return value;
      const upload = await uploadImage({
        modelType: 'employee-profile-image',
        modelId: employeeId,
        dataUrl: value,
        fileName: `${employeeId}-profile-image.png`,
      }).unwrap();
      return upload.url;
    },
    [uploadImage],
  );

  const backToList = useCallback(() => navigate(LIST_PATH), [navigate]);
  const { clearServerError, handleServerError } = server;
  const onSubmit = form.handleSubmit(async (formValues) => {
    clearServerError();
    try {
      if (isEditing) {
        const image = await resolveImage(id, formValues.profileImageUrl);
        await updateEmployee({ id, body: toUpdateEmployeePayload(formValues, image) }).unwrap();
        toast.success('Employee updated');
      } else {
        const created = await createEmployee(toCreateEmployeePayload(formValues)).unwrap();
        if (created.id && formValues.profileImageUrl) {
          const image = await resolveImage(created.id, formValues.profileImageUrl);
          await updateEmployee({ id: created.id, body: { profileImageUrl: image } }).unwrap();
        }
        toast.success('Employee created');
      }
      backToList();
    } catch (error) {
      toast.error(handleServerError(error));
    }
  });

  const notFound = isEditing && !employeeQuery.isFetching && !employeeQuery.data;
  return {
    form,
    isEditing,
    placement,
    onSubmit,
    backToList,
    serverError: server.serverError,
    clearServerError,
    isLoading: isEditing && employeeQuery.isLoading,
    loadError: notFound ? (employeeQuery.error ?? new Error('Employee not found.')) : undefined,
    retry: employeeQuery.refetch,
  };
}
