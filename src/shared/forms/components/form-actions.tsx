import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import type { FormMode } from '../types/form-field';

export interface FormActionsProps {
  mode: FormMode;
  isSubmitting: boolean;
  onCancel: () => void;
  submitLabel?: string;
  cancelLabel?: string;
  /** Extra buttons before Cancel, e.g. an Edit link in view mode. */
  extra?: ReactNode;
}

/** Cancel and Save for `FormPage.footerActions`; view mode shows only a Back button. */
export function FormActions({
  mode,
  isSubmitting,
  onCancel,
  submitLabel,
  cancelLabel,
  extra,
}: FormActionsProps) {
  if (mode === 'view') {
    return (
      <>
        {extra}
        <Button type="button" variant="outline" onClick={onCancel}>
          {cancelLabel ?? 'Back'}
        </Button>
      </>
    );
  }
  return (
    <>
      {extra}
      <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
        {cancelLabel ?? 'Cancel'}
      </Button>
      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? <Spinner aria-hidden="true" /> : null}
        {submitLabel ?? (mode === 'create' ? 'Create' : 'Save changes')}
      </Button>
    </>
  );
}
