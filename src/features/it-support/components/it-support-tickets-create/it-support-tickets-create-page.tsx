import { useMemo } from 'react';
import { FormProvider } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { FileUploadField } from '@/features/uploads/components/file-upload-field';
import { FormFields, type FormFieldConfig } from '@/shared/forms';
import { FormPage, FormSection } from '@/shared/layout';
import {
  NONE,
  useItSupportTicketCreate,
  type TicketFormValues,
} from '../../hooks/use-it-support-ticket-create';
import { TICKET_CATEGORIES, TICKET_PRIORITIES, toOptions } from '../../utils/ticket-format';

const TOP_FIELDS: FormFieldConfig<TicketFormValues>[] = [
  { name: 'subject', label: 'Subject', type: 'text', required: true, span: 'full' },
  { name: 'priority', label: 'Priority', type: 'select', options: toOptions(TICKET_PRIORITIES) },
  { name: 'category', label: 'Category', type: 'select', options: toOptions(TICKET_CATEGORIES) },
];

const DESCRIPTION_FIELD: FormFieldConfig<TicketFormValues>[] = [
  {
    name: 'description',
    label: 'Description',
    type: 'textarea',
    rows: 4,
    span: 'full',
    placeholder: 'Describe the issue',
  },
];

export function ItSupportTicketsCreatePage() {
  const page = useItSupportTicketCreate();
  const saving = page.form.formState.isSubmitting;

  const placeFields = useMemo<FormFieldConfig<TicketFormValues>[]>(
    () => [
      {
        name: 'branchId',
        label: 'Branch',
        type: 'select',
        options: [
          { value: NONE, label: 'No branch' },
          ...page.branchOptions.map((option) => ({ value: option.id, label: option.name })),
        ],
      },
      {
        name: 'locationId',
        label: 'Location',
        type: 'select',
        options: [
          { value: NONE, label: 'No location' },
          ...page.locationOptions.map((option) => ({ value: option.id, label: option.name })),
        ],
      },
    ],
    [page.branchOptions, page.locationOptions],
  );

  return (
    <FormProvider {...page.form}>
      <FormPage
        title="Create IT Support Ticket"
        description="Tell the IT team what is wrong and where; attach screenshots if they help."
        back={{ to: '/it-support/tickets', label: 'Tickets' }}
        onSubmit={page.onSubmit}
        footerActions={
          <>
            <Button type="button" variant="outline" onClick={page.clear} disabled={saving}>
              Clear
            </Button>
            <Button type="button" variant="outline" onClick={page.backToList} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" disabled={!page.canSubmit || saving}>
              {saving ? <Spinner aria-hidden="true" /> : null}
              {saving ? 'Creating...' : 'Create ticket'}
            </Button>
          </>
        }
      >
        <FormSection title="Issue" columns={1}>
          <FormFields fields={TOP_FIELDS} disabled={saving} />
          <FormFields fields={DESCRIPTION_FIELD} disabled={saving} />
        </FormSection>
        <FormSection
          title="Where"
          description="Optional. Locations follow the chosen branch."
          columns={1}
        >
          <FormFields fields={placeFields} disabled={saving} />
        </FormSection>
        <FormSection title="Attachments" columns={1}>
          <FileUploadField
            id="it-support-attachments"
            label="Attachments"
            files={page.files}
            onFilesChange={page.setFiles}
            multiple
            maxFiles={10}
            title="Drop attachments here or click to upload"
            helperText="Supports up to 10 files."
          />
        </FormSection>
      </FormPage>
    </FormProvider>
  );
}
