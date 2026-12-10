import { Controller, type FieldErrors, type UseFormRegisterReturn } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { PHONE_DIGITS, limitPhoneDigits } from '@/lib/phone';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Spinner } from '@/components/ui';
import { BRANCH_TYPE_LABELS, BRANCH_TYPES } from '@/shared/access/constants';
import { FormPage, FormSection } from '@/shared/layout';
import { cn } from '@/lib/utils';
import { useBranchForm } from '../hooks/use-branch-form';
import type { BranchFormInput, BranchFormValues } from '../schemas/branch-form.schema';
import type { Branch } from '../types/branch.types';
import { BranchOperationsFields } from './branch-operations-fields';

interface BranchFormProps {
  mode: 'create' | 'edit';
  initialData?: Partial<Branch>;
  onSubmit: (data: BranchFormValues) => Promise<void>;
  isSubmitting: boolean;
  title: string;
  submitButtonText: string;
}

function TextField({
  id,
  label,
  error,
  className,
  ...input
}: React.ComponentProps<typeof Input> & {
  id: keyof BranchFormInput;
  label: string;
  error?: string;
} & Partial<UseFormRegisterReturn>) {
  return (
    <Field className={className}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input id={id} aria-invalid={Boolean(error)} {...input} />
      {error ? <p className="text-destructive text-sm">{error}</p> : null}
    </Field>
  );
}

const errorOf = (errors: FieldErrors<BranchFormInput>, name: keyof BranchFormInput) =>
  errors[name]?.message;

/** Branch create/edit page: details in two columns, then the handover rules. */
export function BranchForm({
  mode,
  initialData,
  onSubmit,
  isSubmitting,
  title,
  submitButtonText,
}: BranchFormProps) {
  const navigate = useNavigate();
  const { form, submit } = useBranchForm(mode, initialData, onSubmit);
  const { control, register } = form;
  const { errors } = form.formState;

  return (
    <FormPage
      title={title}
      back={{ to: '/branches', label: 'Branches' }}
      onSubmit={(event) => void submit(event)}
      footerActions={
        <>
          <Button type="button" variant="outline" onClick={() => navigate('/branches')}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? <Spinner /> : null}
            {isSubmitting ? `${mode === 'create' ? 'Creating...' : 'Saving...'}` : submitButtonText}
          </Button>
        </>
      }
    >
      <FormSection title="Branch details">
        <TextField
          id="name"
          label="Name"
          placeholder="Branch name"
          error={errorOf(errors, 'name')}
          {...register('name')}
        />
        <Field>
          <FieldLabel htmlFor="type">Type</FieldLabel>
          <Controller
            control={control}
            name="type"
            render={({ field }) => (
              <Select
                value={String(field.value)}
                onValueChange={(value) => field.onChange(Number(value))}
              >
                <SelectTrigger id="type" aria-invalid={Boolean(errors.type)}>
                  <SelectValue placeholder="Select branch type" />
                </SelectTrigger>
                <SelectContent>
                  {BRANCH_TYPES.map((type) => (
                    <SelectItem key={type} value={String(type)}>
                      {BRANCH_TYPE_LABELS[type]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          {errors.type?.message ? (
            <p className="text-destructive text-sm">{errors.type.message}</p>
          ) : null}
        </Field>
        <TextField
          id="telephone"
          label="Telephone"
          placeholder="0240000000"
          inputMode="numeric"
          autoComplete="tel"
          maxLength={PHONE_DIGITS}
          error={errorOf(errors, 'telephone')}
          {...register('telephone', {
            onChange: (event) => {
              event.target.value = limitPhoneDigits(event.target.value);
            },
          })}
        />
        <TextField
          id="email"
          label="Email"
          type="email"
          placeholder="Optional"
          error={errorOf(errors, 'email')}
          {...register('email')}
        />
        <TextField
          id="address"
          label="Address"
          placeholder="Optional"
          className={cn('md:col-span-2')}
          error={errorOf(errors, 'address')}
          {...register('address')}
        />
      </FormSection>
      <FormSection
        title="Handover rules"
        description="Checks staff must complete before parcels leave this branch."
        columns={1}
      >
        <BranchOperationsFields control={control} />
      </FormSection>
    </FormPage>
  );
}
