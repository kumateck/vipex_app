import { useCallback, useRef } from 'react';
import type { FieldPath, FieldValues, UseFormReturn } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useFormServerError } from '@/shared/forms';

/** Toast for a failed save in every inventory form (same text as before the form builder). */
export const INVENTORY_SAVE_FALLBACK = 'Something went wrong. Please try again.';

interface InventoryFormSubmitOptions<TOutput> {
  fieldNames: readonly string[];
  /** Calls the mutation (`.unwrap()`); throw to show the error. */
  save: (values: TOutput) => Promise<unknown>;
  /** Success toast; leave out for forms that never showed one. */
  successMessage?: string;
  /** Checks that need more than the schema; a message is toasted and nothing is saved. */
  validate?: (values: TOutput) => string | null | undefined;
  /** Where to go after a save; `undefined` stays on the page. */
  redirectTo?: string | ((values: TOutput, result: unknown) => string | undefined);
  /** `navigate(..., { replace })`; inventory forms replace by default. */
  replace?: boolean;
  fallbackMessage?: string;
  onSaved?: (values: TOutput, result: unknown) => void;
}

/**
 * Submit handler for inventory forms on `useEntityForm`: one save at a time, success toast,
 * navigation, and on failure the field errors, banner and error toast.
 */
export function useInventoryFormSubmit<TInput extends FieldValues, TOutput extends FieldValues>(
  form: UseFormReturn<TInput, unknown, TOutput>,
  {
    fieldNames,
    save,
    successMessage,
    redirectTo,
    replace = true,
    fallbackMessage = INVENTORY_SAVE_FALLBACK,
    onSaved,
    validate,
  }: InventoryFormSubmitOptions<TOutput>,
) {
  const navigate = useNavigate();
  const lockRef = useRef(false);
  const { serverError, handleServerError, clearServerError } = useFormServerError(
    form,
    fieldNames as readonly FieldPath<TInput>[],
    fallbackMessage,
  );

  const submit = useCallback(
    async (values: TOutput) => {
      if (lockRef.current) return;
      const invalid = validate?.(values);
      if (invalid) {
        toast.error(invalid);
        return;
      }
      lockRef.current = true;
      clearServerError();
      try {
        const result = await save(values);
        if (successMessage) toast.success(successMessage);
        onSaved?.(values, result);
        const to = typeof redirectTo === 'function' ? redirectTo(values, result) : redirectTo;
        if (to) navigate(to, { replace });
      } catch (error) {
        toast.error(handleServerError(error));
      } finally {
        lockRef.current = false;
      }
    },
    [
      clearServerError,
      handleServerError,
      navigate,
      onSaved,
      redirectTo,
      replace,
      save,
      successMessage,
      validate,
    ],
  );

  return { onSubmit: form.handleSubmit(submit), serverError, clearServerError };
}
