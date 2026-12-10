import { useCallback, useState } from 'react';
import type { FieldPath, FieldValues, UseFormSetError } from 'react-hook-form';
import { readServerErrorMessage, readServerFieldErrors } from '../utils/server-errors';

/**
 * Turns a failed submit into field errors (for fields the form knows) and one banner message.
 * Call `handleServerError(error)` in the submit `catch` (it returns the message, e.g. for a toast);
 * `clearServerError()` before retrying.
 */
export function useFormServerError<TValues extends FieldValues>(
  form: { setError: UseFormSetError<TValues> },
  fieldNames: readonly FieldPath<TValues>[],
  fallbackMessage = 'Could not save. Please try again.',
) {
  const [serverError, setServerError] = useState<string | null>(null);
  const { setError } = form;

  const handleServerError = useCallback(
    (error: unknown) => {
      const known = new Set<string>(fieldNames);
      for (const [name, message] of readServerFieldErrors(error)) {
        if (known.has(name)) setError(name as FieldPath<TValues>, { type: 'server', message });
      }
      const message = readServerErrorMessage(error, fallbackMessage);
      setServerError(message);
      return message;
    },
    [fallbackMessage, fieldNames, setError],
  );

  const clearServerError = useCallback(() => setServerError(null), []);

  return { serverError, handleServerError, clearServerError };
}
