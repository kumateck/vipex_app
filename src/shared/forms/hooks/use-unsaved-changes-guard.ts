import { useFormState, type Control, type FieldValues } from 'react-hook-form';
import { isUnsavedFormState } from '../utils/navigation-guard';
import { useDirtyFormRegistration } from './use-dirty-form-registration';

/**
 * Registers a React Hook Form form with the app-wide leave guard: the single
 * `NavigationLeaveGuard` asks before in-app navigation, tab close or reload, and a shared `Dialog`
 * asks before closing over it. Saving (and the redirect after it) never asks.
 */
export function useUnsavedChangesGuard<
  TValues extends FieldValues,
  TContext = unknown,
  TTransformed = TValues,
>(control?: Control<TValues, TContext, TTransformed>, enabled = true) {
  const { isDirty, isSubmitting, isSubmitSuccessful } = useFormState({ control });
  const unsaved = enabled && isUnsavedFormState({ isDirty, isSubmitting, isSubmitSuccessful });
  useDirtyFormRegistration(unsaved);
  return { unsaved };
}
