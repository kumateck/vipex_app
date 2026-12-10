import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { FormSection } from '@/shared/layout';
import { InventoryFormPage } from '../../shared';
import {
  inventoryCategoryFormSchema,
  type InventoryCategoryFormValues,
} from '../schemas/inventory-category-form.schema';
import type { InventoryCategory } from '../types/inventory-category.types';

interface InventoryCategoryFormProps {
  mode: 'create' | 'edit';
  initialData?: Partial<InventoryCategory>;
  onSubmit: (data: InventoryCategoryFormValues) => Promise<void>;
  isSubmitting: boolean;
  title: string;
  submitButtonText: string;
  loading?: boolean;
  error?: unknown;
  onRetry?: () => void;
}

const BACK = { to: '/inventory/categories', label: 'Back to categories' };

export function InventoryCategoryForm({
  mode,
  initialData,
  onSubmit,
  isSubmitting,
  title,
  submitButtonText,
  loading,
  error,
  onRetry,
}: InventoryCategoryFormProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<InventoryCategoryFormValues>({
    resolver: zodResolver(inventoryCategoryFormSchema),
    defaultValues: {
      name: '',
      description: '',
    },
    mode: 'onSubmit',
  });

  useEffect(() => {
    if (mode === 'edit' && initialData) {
      reset({
        name: initialData.name ?? '',
        description: initialData.description ?? '',
      });
      return;
    }

    reset({
      name: '',
      description: '',
    });
  }, [initialData, mode, reset]);

  return (
    <InventoryFormPage
      title={title}
      back={BACK}
      onSubmit={handleSubmit(onSubmit)}
      submitLabel={submitButtonText}
      submittingLabel={mode === 'create' ? 'Creating...' : 'Saving...'}
      isSubmitting={isSubmitting}
      loading={loading}
      error={error}
      onRetry={onRetry}
    >
      <FormSection title="Category" columns={1}>
        <Field>
          <FieldLabel htmlFor="name">Name</FieldLabel>
          <Input
            id="name"
            placeholder="Product category name"
            aria-invalid={!!errors.name}
            {...register('name')}
          />
          {errors.name?.message ? (
            <p className="text-sm text-destructive">{errors.name.message}</p>
          ) : null}
        </Field>
        <Field>
          <FieldLabel htmlFor="description">Description</FieldLabel>
          <Input
            id="description"
            placeholder="Optional"
            aria-invalid={!!errors.description}
            {...register('description')}
          />
          {errors.description?.message ? (
            <p className="text-sm text-destructive">{errors.description.message}</p>
          ) : null}
        </Field>
      </FormSection>
    </InventoryFormPage>
  );
}
