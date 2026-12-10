import type { Control, FieldValues } from 'react-hook-form';
import { useUnsavedChangesGuard } from '../hooks/use-unsaved-changes-guard';

/**
 * Registers a form with the app-wide leave guard and renders nothing; the "Leave without saving?"
 * dialog comes from `NavigationLeaveGuard` (route changes) and the shared `Dialog` (closing). Forms
 * rendered with `Form` or `FormFields` are registered already; use this for any other form.
 */
export function UnsavedChangesPrompt<
  TValues extends FieldValues,
  TContext = unknown,
  TTransformed = TValues,
>({
  control,
  enabled = true,
}: {
  control?: Control<TValues, TContext, TTransformed>;
  enabled?: boolean;
}) {
  useUnsavedChangesGuard(control, enabled);
  return null;
}
