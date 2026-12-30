import { useState, type ReactNode } from 'react';
import { FormProvider, type FieldValues, type UseFormReturn } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Spinner } from '@/components/ui/spinner';
import { FormFields, type FormFieldConfig } from '@/shared/forms';
import { ConfirmDialog } from '@/shared/layout';

export interface SetupDeleteAction {
  label: string;
  disabled: boolean;
  onClick: () => void;
  /** Asked before `onClick`; leave out when `onClick` opens its own confirmation. */
  confirmDescription?: string;
}

export interface SetupFormDialogProps<T extends FieldValues> {
  open: boolean;
  onClose: () => void;
  form: UseFormReturn<T, unknown, T>;
  editing: boolean;
  /** Lower-case record name used in the confirmation text, e.g. `tax profile`. */
  entityLabel: string;
  title: string;
  description: ReactNode;
  fields: readonly FormFieldConfig<T>[];
  /** Custom inputs shown above the standard fields (e.g. the policy code combobox). */
  leading?: ReactNode;
  saveLabel: string;
  saving: boolean;
  saveDisabled: boolean;
  /** Reports any problem to the user and returns false when the form cannot be saved yet. */
  onValidate: () => boolean;
  onSave: () => void;
  /** Shown only while editing a record the user may delete. */
  deleteAction?: SetupDeleteAction | null;
  /** Short rule shown under the fields. */
  note?: ReactNode;
  /** Change history of the record being edited. */
  history?: ReactNode;
}

/** Create/edit dialog shared by the setup tabs; saving and deleting ask for confirmation first. */
export function SetupFormDialog<T extends FieldValues>({
  open,
  onClose,
  form,
  editing,
  entityLabel,
  title,
  description,
  fields,
  leading,
  saveLabel,
  saving,
  saveDisabled,
  onValidate,
  onSave,
  deleteAction,
  note,
  history,
}: SetupFormDialogProps<T>) {
  const [confirming, setConfirming] = useState<'save' | 'delete' | null>(null);
  const busy = saving || Boolean(deleteAction?.disabled);
  const stopConfirming = () => setConfirming(null);

  async function requestSave() {
    if (saveDisabled || !(await form.trigger())) return;
    if (onValidate()) setConfirming('save');
  }

  return (
    <>
      <Dialog open={open} onOpenChange={(next) => (next || busy ? null : onClose())}>
        <DialogContent className="flex max-h-[90dvh] flex-col overflow-hidden sm:max-w-3xl">
          <DialogHeader className="pr-6">
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>
          <FormProvider {...form}>
            <form
              noValidate
              className="flex min-h-0 flex-1 flex-col gap-4"
              onSubmit={(event) => {
                event.preventDefault();
                void requestSave();
              }}
            >
              <div className="-mx-1 min-h-0 flex-1 space-y-layout overflow-y-auto px-1 pb-1">
                {leading}
                <FormFields fields={fields} columns={2} disabled={busy} />
                {note ? <p className="text-muted-foreground text-sm">{note}</p> : null}
                {history}
              </div>
              <DialogFooter>
                {deleteAction ? (
                  <Button
                    type="button"
                    variant="destructive"
                    className="sm:mr-auto"
                    disabled={busy}
                    onClick={() =>
                      deleteAction.confirmDescription
                        ? setConfirming('delete')
                        : deleteAction.onClick()
                    }
                  >
                    {deleteAction.label}
                  </Button>
                ) : null}
                <Button type="button" variant="outline" disabled={busy} onClick={onClose}>
                  Cancel
                </Button>
                <Button type="submit" disabled={saveDisabled || busy}>
                  {saving ? <Spinner aria-hidden="true" /> : null}
                  {saveLabel}
                </Button>
              </DialogFooter>
            </form>
          </FormProvider>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={confirming === 'save'}
        title={editing ? `Update this ${entityLabel}?` : `Create this ${entityLabel}?`}
        description={
          editing
            ? `Your changes to this ${entityLabel} will apply across the whole company.`
            : `This ${entityLabel} will be available across the whole company.`
        }
        confirmLabel={saveLabel}
        onCancel={stopConfirming}
        onConfirm={() => {
          stopConfirming();
          onSave();
        }}
      />
      <ConfirmDialog
        open={confirming === 'delete'}
        destructive
        title={`Delete this ${entityLabel}?`}
        description={deleteAction?.confirmDescription}
        confirmLabel={deleteAction?.label ?? 'Delete'}
        onCancel={stopConfirming}
        onConfirm={() => {
          stopConfirming();
          deleteAction?.onClick();
        }}
      />
    </>
  );
}
