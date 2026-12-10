import { useMemo } from 'react';
import { FormProvider, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { FormFields, useEntityForm, type FormFieldConfig } from '@/shared/forms';
import { PROVIDER_CHANNEL_OPTIONS } from '../utils/notification-status';
import {
  parseJsonText,
  providerFormSchema,
  toPrettyJson,
  type NotificationProviderFormValues,
  type ProviderFormFields,
} from '../types/notification-forms';

export type { NotificationProviderFormValues } from '../types/notification-forms';

type NotificationProviderFormProps = {
  mode: 'create' | 'edit';
  isSubmitting: boolean;
  initialValues?: Partial<NotificationProviderFormValues>;
  onSubmit: (values: NotificationProviderFormValues) => Promise<void> | void;
  onCancel: () => void;
};

const DEFAULT_VALUES: NotificationProviderFormValues = {
  channel: 'sms',
  providerKey: 'log_only',
  name: '',
  configJson: null,
  isActive: true,
  isDefault: false,
};

const CONFIG_HINTS: Record<string, string> = {
  mtn: 'MTN SMS expects: { "subscriptionKey": "...", "senderId": "...", "apiUrl": "https://..." (optional) }',
  mnotify:
    'mNotify expects: { "apiKey": "...", "senderId": "...", "apiUrl": "https://api.mnotify.com/api" (optional) }',
  custom_webhook:
    'Custom webhook expects: { "url": "https://...", "headers": { "x-api-key": "..." } }',
  log_only: 'log_only ignores config — sends are simulated and logged only. Useful for testing.',
  momo: 'MTN MoMo expects: { "subscriptionKey": "...", "apiUser": "...", "apiKey": "...", "targetEnvironment": "sandbox" (optional), "baseUrl": "https://..." (optional) }',
};

function toFields(initial?: Partial<NotificationProviderFormValues>): ProviderFormFields {
  const next = { ...DEFAULT_VALUES, ...initial };
  return {
    channel: next.channel,
    providerKey: next.providerKey,
    name: next.name,
    configText: toPrettyJson(next.configJson, '{}'),
    isActive: next.isActive,
    isDefault: next.isDefault,
  };
}

export function NotificationProviderForm({
  mode,
  isSubmitting,
  initialValues,
  onSubmit,
  onCancel,
}: NotificationProviderFormProps) {
  const values = useMemo(() => toFields(initialValues), [initialValues]);
  const form = useEntityForm({ schema: providerFormSchema, defaultValues: values, values });
  const providerKey = useWatch({ control: form.control, name: 'providerKey' });
  const hint = CONFIG_HINTS[providerKey.trim().toLowerCase()];

  const fields = useMemo<FormFieldConfig<ProviderFormFields>[]>(
    () => [
      {
        name: 'channel',
        label: 'Channel',
        type: 'select',
        options: PROVIDER_CHANNEL_OPTIONS,
        readOnlyIn: ['edit'],
      },
      {
        name: 'providerKey',
        label: 'Provider Key',
        type: 'text',
        required: true,
        placeholder: 'log_only, custom_webhook, mtn, mnotify',
        readOnlyIn: ['edit'],
      },
      {
        name: 'name',
        label: 'Provider Name',
        type: 'text',
        required: true,
        span: 'full',
        placeholder: 'Friendly provider name',
      },
      {
        name: 'configText',
        label: 'Provider Config (JSON)',
        type: 'textarea',
        rows: 8,
        span: 'full',
        placeholder: '{"url":"https://api.example.com/send","headers":{"x-api-key":"..."}}',
        ...(hint ? { description: hint } : {}),
      },
      { name: 'isActive', label: 'Active', type: 'checkbox' },
      { name: 'isDefault', label: 'Set as default', type: 'checkbox' },
    ],
    [hint],
  );

  /** Rejects (after a toast) so the leave guard still treats the form as unsaved. */
  const fail = (message: string): never => {
    toast.error(message);
    throw new Error(message);
  };

  const submit = async (fields: ProviderFormFields) => {
    if (!fields.name.trim()) fail('Provider name is required');
    if (!fields.providerKey.trim()) fail('Provider key is required');
    const parsedConfig = parseJsonText(fields.configText);
    if (parsedConfig === undefined) fail('Provider config must be valid JSON');

    await onSubmit({
      channel: fields.channel,
      providerKey: fields.providerKey.trim(),
      name: fields.name.trim(),
      configJson: parsedConfig,
      isActive: fields.isActive,
      isDefault: fields.isDefault,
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
        <FormFields fields={fields} mode={mode} disabled={isSubmitting} />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {mode === 'create' ? 'Create provider' : 'Save changes'}
          </Button>
        </div>
      </form>
    </FormProvider>
  );
}
