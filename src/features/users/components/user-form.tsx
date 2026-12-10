import { Controller } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select-searchable';
import { Spinner } from '@/components/ui';
import { sanitizeNumber, sanitizeString } from '@/lib/utils';
import { PHONE_DIGITS, limitPhoneDigits } from '@/lib/phone';
import { FormPage, FormSection } from '@/shared/layout';
import { useUserForm } from '../hooks/use-user-form';
import type { UserFormValues } from '../schemas/user-form.schema';
import type { User } from '../types/user.types';
import { UserAccessFields } from './user-access-fields';
import { userStatusOptions } from './user-columns';

interface UserFormProps {
  mode: 'create' | 'edit';
  initialData?: Partial<User>;
  onSubmit: (data: UserFormValues) => Promise<void>;
  isSubmitting: boolean;
  title: string;
  submitButtonText: string;
}

/** User create/edit page: contact details and access, each in two columns. */
export function UserForm({
  mode,
  initialData,
  onSubmit,
  isSubmitting,
  title,
  submitButtonText,
}: UserFormProps) {
  const navigate = useNavigate();
  const state = useUserForm(mode, initialData);
  const { control, register, handleSubmit, errors } = state.form;

  return (
    <FormPage
      title={title}
      back={{ to: '/users', label: 'Users' }}
      onSubmit={(event) => void handleSubmit(onSubmit)(event)}
      footerActions={
        <>
          <Button type="button" variant="outline" onClick={() => navigate('/users')}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? <Spinner /> : null}
            {isSubmitting ? `${mode === 'create' ? 'Creating...' : 'Saving...'}` : submitButtonText}
          </Button>
        </>
      }
    >
      <FormSection title="Contact">
        <Field>
          <FieldLabel htmlFor="fullname">Full name</FieldLabel>
          <Input
            id="fullname"
            placeholder="Full name"
            aria-invalid={!!errors.fullname}
            {...register('fullname')}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="email">Email</FieldLabel>
          <Input
            id="email"
            type="email"
            placeholder="Email"
            aria-invalid={!!errors.email}
            {...register('email')}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="telephone">Telephone</FieldLabel>
          <Input
            id="telephone"
            placeholder="0240000000"
            inputMode="numeric"
            autoComplete="tel"
            maxLength={PHONE_DIGITS}
            aria-invalid={!!errors.telephone}
            {...register('telephone', {
              onChange: (event) => {
                event.target.value = limitPhoneDigits(event.target.value);
              },
            })}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="status">Status</FieldLabel>
          <Controller
            control={control}
            name="status"
            render={({ field }) => (
              <Select
                value={sanitizeString(field.value)}
                onValueChange={(value) => field.onChange(sanitizeNumber(value))}
              >
                <SelectTrigger id="status" aria-invalid={!!errors.status}>
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  {userStatusOptions.map((option) => (
                    <SelectItem key={option.value} value={sanitizeString(option.value)}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </Field>
      </FormSection>
      <FormSection
        title="Access"
        description="Role and the branch and location this user works from."
      >
        <UserAccessFields state={state} />
      </FormSection>
    </FormPage>
  );
}
