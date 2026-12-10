import { FormProvider } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { FormFields, type FormFieldConfig } from '@/shared/forms';
import { useSmsTemplateForm, type SmsTemplateDraft } from '../hooks';
import type { CompanySmsTemplate } from '../types';
import { BULK_SMS_VARIABLES } from '../utils';

const NAME_FIELDS: FormFieldConfig<SmsTemplateDraft>[] = [
  { name: 'name', label: 'Template name', type: 'text', placeholder: 'Customer announcement' },
  {
    name: 'code',
    label: 'Template code',
    type: 'text',
    placeholder: 'customer_announcement',
    readOnlyIn: ['edit'],
  },
  {
    name: 'body',
    label: 'Message',
    type: 'textarea',
    rows: 7,
    span: 'full',
    placeholder: 'Hello {{recipientName}}, ...',
  },
];

const ACTIVE_FIELD: FormFieldConfig<SmsTemplateDraft>[] = [
  { name: 'isActive', label: 'Template active', type: 'checkbox', span: 'full' },
];

export function SmsTemplateDialog({
  template,
  onClose,
}: {
  template?: CompanySmsTemplate | null;
  onClose: () => void;
}) {
  const sms = useSmsTemplateForm(template, onClose);
  const mode = sms.isEditing ? 'edit' : 'create';

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{sms.isEditing ? 'Edit SMS Template' : 'Add SMS Template'}</DialogTitle>
          <DialogDescription>
            Reusable templates can be selected when creating a bulk SMS campaign.
          </DialogDescription>
        </DialogHeader>
        <FormProvider {...sms.form}>
          <form id="sms-template-form" noValidate className="space-y-4" onSubmit={sms.onSubmit}>
            <FormFields fields={NAME_FIELDS} mode={mode} disabled={sms.isSaving} />
            <div className="space-y-2">
              <p className="text-sm font-medium">Available bulk SMS variables</p>
              <div className="flex flex-wrap gap-2">
                {BULK_SMS_VARIABLES.map((variable) => (
                  <Button
                    key={variable}
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 font-mono text-xs"
                    onClick={() => sms.insertVariable(variable)}
                  >
                    {`{{${variable}}}`}
                  </Button>
                ))}
              </div>
            </div>
            <FormFields fields={ACTIVE_FIELD} mode={mode} disabled={sms.isSaving} />
          </form>
        </FormProvider>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="sms-template-form" disabled={sms.isSaving}>
            {sms.isSaving ? 'Saving...' : sms.isEditing ? 'Save changes' : 'Create template'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
