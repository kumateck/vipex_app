import { getErrorMessage as getApplicationErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useCallback, useMemo } from 'react';
import { useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { useEntityForm } from '@/shared/forms';
import { useCreateBulkSmsCampaignMutation } from '../services';
import type { BulkSmsAudience, CompanySmsTemplate } from '../types';
import { appendSmsVariable, getUnsupportedBulkSmsVariables } from '../utils';

const bulkSmsDraftSchema = z.object({
  name: z.string(),
  audienceType: z.custom<BulkSmsAudience>(),
  source: z.enum(['template', 'new']),
  templateId: z.string(),
  body: z.string(),
});
type BulkSmsDraft = z.infer<typeof bulkSmsDraftSchema>;

const INITIAL_DRAFT: BulkSmsDraft = {
  name: '',
  audienceType: 'customers_all',
  source: 'template',
  templateId: '',
  body: '',
};

export function useBulkSmsComposer(templates: CompanySmsTemplate[], onCreated: () => void) {
  // react-hook-form holds the draft; `updateDraft` keeps the field components' patch API.
  const form = useEntityForm({ schema: bulkSmsDraftSchema, defaultValues: INITIAL_DRAFT });
  const draft = useWatch({ control: form.control }) as BulkSmsDraft;
  const updateDraft = useCallback(
    (patch: Partial<BulkSmsDraft>) => {
      for (const [key, value] of Object.entries(patch)) {
        form.setValue(key as keyof BulkSmsDraft, value as never, { shouldDirty: true });
      }
    },
    [form],
  );
  const [createCampaign, { isLoading }] = useCreateBulkSmsCampaignMutation();
  const selectedTemplate = useMemo(
    () => templates.find((template) => template.id === draft.templateId),
    [draft.templateId, templates],
  );

  const create = useCallback(
    async (submitForApproval: boolean) => {
      if (!draft.name.trim()) {
        toast.error('Bulk SMS name is required');
        return;
      }
      if (draft.source === 'template' && !draft.templateId) {
        toast.error('Select an SMS template');
        return;
      }
      if (draft.source === 'new' && !draft.body.trim()) {
        toast.error('Enter the SMS message');
        return;
      }
      const messageBody = draft.source === 'template' ? selectedTemplate?.body : draft.body;
      const unsupportedVariables = getUnsupportedBulkSmsVariables(messageBody ?? '');
      if (unsupportedVariables.length) {
        toast.error(`Unsupported bulk SMS variables: ${unsupportedVariables.join(', ')}`);
        return;
      }
      try {
        await createCampaign({
          name: draft.name.trim(),
          audienceType: draft.audienceType,
          templateId: draft.source === 'template' ? draft.templateId : null,
          body: draft.source === 'new' ? draft.body.trim() : null,
          submitForApproval,
        }).unwrap();
        toast.success(
          submitForApproval ? 'Bulk SMS submitted for approval' : 'Bulk SMS draft saved',
        );
        form.reset(INITIAL_DRAFT);
        onCreated();
      } catch (error) {
        toast.error(getApplicationErrorMessage(error, '') || 'Failed to create bulk SMS');
      }
    },
    [createCampaign, draft, form, onCreated, selectedTemplate?.body],
  );

  return {
    create,
    draft,
    isLoading,
    selectedTemplate,
    insertVariable: (variable: string) =>
      updateDraft({ body: appendSmsVariable(draft.body, variable) }),
    updateDraft,
  };
}
