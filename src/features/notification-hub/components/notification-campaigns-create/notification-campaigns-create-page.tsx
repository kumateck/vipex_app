import { useMemo } from 'react';
import { FormProvider } from 'react-hook-form';
import { FormActions, FormFields, type FormFieldConfig } from '@/shared/forms';
import { FormPage, FormSection } from '@/shared/layout';
import {
  NO_TEMPLATE,
  useNotificationCampaignCreate,
  type CampaignFormValues,
} from '../../hooks/use-notification-campaign-create';
import { CHANNEL_OPTIONS } from '../../utils/notification-status';

const AUDIENCE_OPTIONS = [
  { value: 'customers_all', label: 'All Customers' },
  { value: 'users_all', label: 'All Users' },
  { value: 'employees_all', label: 'All Employees' },
  { value: 'employees_birthday_today', label: 'Employees Birthday (Today)' },
];

const MESSAGE_FIELDS: FormFieldConfig<CampaignFormValues>[] = [
  {
    name: 'subjectOverride',
    label: 'Subject Override (email)',
    type: 'text',
    span: 'full',
    placeholder: 'Leave blank to use template subject',
  },
  {
    name: 'bodyOverride',
    label: 'Body Override',
    type: 'textarea',
    rows: 7,
    span: 'full',
    placeholder: 'Leave blank to use template body',
  },
  {
    name: 'scheduledAt',
    label: 'Schedule At (optional)',
    type: 'datetime',
    placeholder: 'Select schedule date and time',
  },
];

export function NotificationCampaignsCreatePage() {
  const page = useNotificationCampaignCreate();
  const saving = page.form.formState.isSubmitting;

  const campaignFields = useMemo<FormFieldConfig<CampaignFormValues>[]>(
    () => [
      { name: 'name', label: 'Campaign Name', type: 'text', required: true },
      {
        name: 'eventCode',
        label: 'Event Code (optional)',
        type: 'text',
        placeholder: 'holiday, birthday, celebration',
      },
      { name: 'channel', label: 'Channel', type: 'select', options: CHANNEL_OPTIONS },
      { name: 'audienceType', label: 'Audience', type: 'select', options: AUDIENCE_OPTIONS },
      {
        name: 'templateId',
        label: 'Template (optional)',
        type: 'select',
        span: 'full',
        options: [
          { value: NO_TEMPLATE, label: 'No template' },
          ...page.templateOptions.map((template) => ({
            value: template.id,
            label: `${template.name} (${template.code})`,
          })),
        ],
      },
    ],
    [page.templateOptions],
  );

  return (
    <FormProvider {...page.form}>
      <FormPage
        title="Create Notification Campaign"
        description="Choose the channel and audience, then a template or your own message."
        back={{ to: '/notification-hub/campaigns', label: 'Campaigns' }}
        onSubmit={page.onSubmit}
        footerActions={
          <FormActions
            mode="create"
            isSubmitting={saving}
            onCancel={page.backToList}
            submitLabel="Save campaign"
          />
        }
      >
        <FormSection title="Campaign" columns={1}>
          <FormFields fields={campaignFields} disabled={saving} />
        </FormSection>
        <FormSection title="Message" columns={1}>
          <FormFields fields={MESSAGE_FIELDS} disabled={saving} />
        </FormSection>
      </FormPage>
    </FormProvider>
  );
}
