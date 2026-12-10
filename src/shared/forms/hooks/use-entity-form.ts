import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, type DefaultValues, type FieldValues } from 'react-hook-form';
import type { z } from 'zod';

interface UseEntityFormOptions<TInput extends FieldValues, TOutput extends FieldValues> {
  schema: z.ZodType<TOutput, TInput>;
  defaultValues: DefaultValues<TInput>;
  /** Loaded record for edit and view; the form resets to it when it arrives or changes. */
  values?: TInput;
}

/**
 * React Hook Form wired to a Zod schema, validating a field once it has been touched. Field values
 * are the schema's input type; `handleSubmit` receives its parsed output.
 */
export function useEntityForm<TInput extends FieldValues, TOutput extends FieldValues>({
  schema,
  defaultValues,
  values,
}: UseEntityFormOptions<TInput, TOutput>) {
  return useForm<TInput, unknown, TOutput>({
    resolver: zodResolver(schema),
    defaultValues,
    values,
    mode: 'onTouched',
    resetOptions: { keepDirtyValues: true },
  });
}
