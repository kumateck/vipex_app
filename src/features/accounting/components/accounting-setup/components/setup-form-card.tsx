import type { ReactNode } from 'react';
import { FormProvider, type FieldValues, type UseFormReturn } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { FormFields, type FormFieldConfig } from '@/shared/forms';
import { FormActionBar, FormSection } from '@/shared/layout';

export interface SetupFormCardProps<T extends FieldValues> {
  form: UseFormReturn<T, unknown, T>;
  title: string;
  description: ReactNode;
  fields: readonly FormFieldConfig<T>[];
  /** Custom inputs shown above the standard fields (e.g. the policy code combobox). */
  leading?: ReactNode;
  saveLabel: string;
  saving: boolean;
  saveDisabled: boolean;
  onSave: () => void;
  /** Shown only while editing a record the user may delete. */
  deleteAction?: { label: string; disabled: boolean; onClick: () => void } | null;
  onClear: () => void;
  /** Short rule shown on the left of the action bar. */
  note?: ReactNode;
}

/** Setup tab editor: one form section with a fixed action bar (Clear, Delete, Save). */
export function SetupFormCard<T extends FieldValues>({
  form,
  title,
  description,
  fields,
  leading,
  saveLabel,
  saving,
  saveDisabled,
  onSave,
  deleteAction,
  onClear,
  note,
}: SetupFormCardProps<T>) {
  return (
    <FormProvider {...form}>
      <form
        noValidate
        className="space-y-layout"
        onSubmit={(event) => {
          event.preventDefault();
          onSave();
        }}
      >
        <FormSection title={title} description={description} columns={1}>
          {leading}
          <FormFields fields={fields} columns={3} disabled={saving} />
        </FormSection>
        <FormActionBar note={note}>
          <Button type="button" variant="outline" onClick={onClear}>
            Clear
          </Button>
          {deleteAction ? (
            <Button
              type="button"
              variant="destructive"
              onClick={deleteAction.onClick}
              disabled={deleteAction.disabled}
            >
              {deleteAction.label}
            </Button>
          ) : null}
          <Button type="submit" disabled={saveDisabled}>
            {saving ? <Spinner aria-hidden="true" /> : null}
            {saveLabel}
          </Button>
        </FormActionBar>
      </form>
    </FormProvider>
  );
}
