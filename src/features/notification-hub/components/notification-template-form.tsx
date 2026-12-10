import { useMemo } from 'react';
import { FormProvider } from 'react-hook-form';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { FormFields, useEntityForm, type FormFieldConfig } from '@/shared/forms';
import { CHANNEL_OPTIONS } from '../utils/notification-status';
import {
  parseJsonText,
  templateFormSchema,
  toPrettyJson,
  type NotificationTemplateFormValues,
  type TemplateFormFields,
} from '../types/notification-forms';

export type { NotificationTemplateFormValues } from '../types/notification-forms';

type NotificationTemplateFormProps = {
  mode: 'create' | 'edit';
  isSubmitting: boolean;
  initialValues?: Partial<NotificationTemplateFormValues>;
  onSubmit: (values: NotificationTemplateFormValues) => Promise<void> | void;
  onCancel: () => void;
};

const DEFAULT_VALUES: NotificationTemplateFormValues = {
  channel: 'sms',
  code: '',
  name: '',
  subject: '',
  body: '',
  variablesJson: [],
  isActive: true,
};

function withBranchPhoneVariable(code: string, value: unknown) {
  if (!code.startsWith('parcel_status_call_') || !Array.isArray(value)) return value;
  return value.includes('branchPhone') ? value : [...value, 'branchPhone'];
}

function toFields(initial?: Partial<NotificationTemplateFormValues>): TemplateFormFields {
  const next = { ...DEFAULT_VALUES, ...initial };
  return {
    channel: next.channel,
    code: next.code,
    name: next.name,
    subject: next.subject,
    body: next.body,
    variablesText: toPrettyJson(withBranchPhoneVariable(next.code, next.variablesJson), '[]'),
    isActive: next.isActive,
  };
}

const FIELDS: FormFieldConfig<TemplateFormFields>[] = [
  {
    name: 'channel',
    label: 'Channel',
    type: 'select',
    options: CHANNEL_OPTIONS,
    readOnlyIn: ['edit'],
  },
  { name: 'code', label: 'Template Code', type: 'text', required: true, readOnlyIn: ['edit'] },
  { name: 'name', label: 'Template Name', type: 'text', required: true, span: 'full' },
  { name: 'subject', label: 'Subject (email only)', type: 'text', span: 'full' },
  {
    name: 'body',
    label: 'Body',
    type: 'textarea',
    rows: 7,
    required: true,
    span: 'full',
    placeholder: 'Use variables like {{recipientName}} and {{date}}',
  },
  {
    name: 'variablesText',
    label: 'Variables JSON',
    type: 'textarea',
    rows: 4,
    span: 'full',
    placeholder: '["recipientName","date"]',
  },
  { name: 'isActive', label: 'Template Active', type: 'checkbox', span: 'full' },
];

export function NotificationTemplateForm({
  mode,
  isSubmitting,
  initialValues,
  onSubmit,
  onCancel,
}: NotificationTemplateFormProps) {
  const values = useMemo(() => toFields(initialValues), [initialValues]);
  const form = useEntityForm({ schema: templateFormSchema, defaultValues: values, values });

  /** Rejects (after a toast) so the leave guard still treats the form as unsaved. */
  const fail = (message: string): never => {
    toast.error(message);
    throw new Error(message);
  };

  const submit = async (fields: TemplateFormFields) => {
    if (!fields.name.trim()) fail('Template name is required');
    if (!fields.code.trim()) fail('Template code is required');
    if (!fields.body.trim()) fail('Template body is required');
    const parsedVariables = parseJsonText(fields.variablesText);
    if (parsedVariables === undefined) fail('Variables JSON must be valid JSON');

    await onSubmit({
      channel: fields.channel,
      code: fields.code.trim(),
      name: fields.name.trim(),
      subject: fields.subject,
      body: fields.body,
      variablesJson: parsedVariables,
      isActive: fields.isActive,
    });
  };

  return (
    <FormProvider {...form}>
      <form
        noValidate
        className="space-y-4"
        onSubmit={(event) =>
          void form
            .handleSubmit(submit)(event)
            .catch(() => undefined)
        }
      >
        <FormFields fields={FIELDS} mode={mode} disabled={isSubmitting} />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {mode === 'create' ? 'Create template' : 'Save changes'}
          </Button>
        </div>
      </form>
    </FormProvider>
  );
}
