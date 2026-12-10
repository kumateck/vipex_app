import { Controller } from 'react-hook-form';
import { Field, FieldLabel } from '@/components/ui/field';
import { SearchableSelect } from '@/components/ui/searchable-select';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select-searchable';
import { sanitizeNumber, sanitizeString } from '@/lib/utils';
import type { useUserForm } from '../hooks/use-user-form';

type UserFormState = ReturnType<typeof useUserForm>;

/** Role, branch, location, user type and (for cashiers) cashier type. */
export function UserAccessFields({ state }: { state: UserFormState }) {
  const { control, errors } = state.form;
  const { options } = state;
  return (
    <>
      <Field>
        <FieldLabel htmlFor="roleId">Role</FieldLabel>
        <Controller
          control={control}
          name="roleId"
          render={({ field }) => (
            <SearchableSelect
              value={field.value}
              onValueChange={field.onChange}
              isLoading={state.isLoadingRoles}
              disabled={state.isLoadingRoles}
              placeholder={state.isLoadingRoles ? 'Loading roles...' : 'Select role'}
              searchPlaceholder="Search role..."
              options={options.roleOptions.map((role) => ({ value: role.id, label: role.name }))}
            />
          )}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="branchId">Branch</FieldLabel>
        <Controller
          control={control}
          name="branchId"
          render={({ field }) => (
            <SearchableSelect
              value={field.value}
              onValueChange={field.onChange}
              isLoading={state.isLoadingBranches}
              disabled={
                state.isLoadingBranches ||
                state.isBranchManagerActor ||
                state.isLocationManagerActor
              }
              placeholder={state.isLoadingBranches ? 'Loading branches...' : 'Select branch'}
              searchPlaceholder="Search branch..."
              options={options.branchOptions.map((branch) => ({
                value: branch.id,
                label: branch.name,
              }))}
            />
          )}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="locationId">Location</FieldLabel>
        <Controller
          control={control}
          name="locationId"
          render={({ field }) => (
            <SearchableSelect
              value={field.value ?? '__any__'}
              onValueChange={(value: string) => field.onChange(value === '__any__' ? '' : value)}
              disabled={!state.effectiveBranchId || state.isLocationManagerActor}
              placeholder={!state.effectiveBranchId ? 'Select branch first' : 'Any location'}
              searchPlaceholder="Search location..."
              options={[
                ...(state.isLocationManagerActor
                  ? []
                  : [{ value: '__any__', label: 'Any location' }]),
                ...options.locationOptionsWithCurrent.map((location) => ({
                  value: location.id,
                  label: location.name,
                })),
              ]}
            />
          )}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="userType">User type</FieldLabel>
        <Controller
          control={control}
          name="userType"
          render={({ field }) => (
            <SearchableSelect
              value={sanitizeString(field.value)}
              onValueChange={(value) => field.onChange(sanitizeNumber(value))}
              placeholder="Select user type"
              searchPlaceholder="Search user type..."
              options={options.userTypeOptions.map((type) => ({
                value: sanitizeString(type.value),
                label: type.label,
              }))}
            />
          )}
        />
      </Field>
      {state.isCashierUserType ? (
        <Field>
          <FieldLabel htmlFor="cashierType">Cashier type</FieldLabel>
          <Controller
            control={control}
            name="cashierType"
            render={({ field }) => (
              <Select
                value={
                  field.value !== null && field.value !== undefined
                    ? sanitizeString(field.value)
                    : ''
                }
                onValueChange={(value) => field.onChange(sanitizeNumber(value))}
              >
                <SelectTrigger id="cashierType" aria-invalid={!!errors.cashierType}>
                  <SelectValue placeholder="Select cashier type" />
                </SelectTrigger>
                <SelectContent>
                  {options.cashierTypeOptions.map((type) => (
                    <SelectItem key={type.value} value={sanitizeString(type.value)}>
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </Field>
      ) : null}
    </>
  );
}
