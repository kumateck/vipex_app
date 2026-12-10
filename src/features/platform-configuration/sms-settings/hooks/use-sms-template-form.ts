import { getErrorMessage as getApplicationErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { toast } from 'sonner';
import { z } from 'zod';
import { useEntityForm } from '@/shared/forms';
import {
  useCreateCompanySmsTemplateMutation,
  useUpdateCompanySmsTemplateMutation,
} from '../services';
import type { CompanySmsTemplate, SmsTemplateFormValues } from '../types';
import {
  appendSmsVariable,
  extractSmsTemplateVariables,
  getUnsupportedBulkSmsVariables,
} from '../utils';

const templateDraftSchema = z.object({
  code: z.string(),
  name: z.string(),
  body: z.string().max(2000, 'Message must be 2000 characters or fewer'),
  isActive: z.boolean(),
});
export type SmsTemplateDraft = z.infer<typeof templateDraftSchema>;

function getInitialDraft(template?: CompanySmsTemplate | null): SmsTemplateDraft {
  return {
    code: template?.code ?? '',
    name: template?.name ?? '',
    body: template?.body ?? '',
    isActive: template?.isActive ?? true,
  };
}

/** SMS template add/edit; same checks, payload and toasts as before. */
export function useSmsTemplateForm(
  template: CompanySmsTemplate | null | undefined,
  onSaved: () => void,
) {
  const form = useEntityForm({
    schema: templateDraftSchema,
    defaultValues: getInitialDraft(template),
  });
  const [createTemplate] = useCreateCompanySmsTemplateMutation();
  const [updateTemplate] = useUpdateCompanySmsTemplateMutation();
  const isEditing = Boolean(template);

  const save = async (draft: SmsTemplateDraft) => {
    if (!draft.name.trim() || !draft.code.trim() || !draft.body.trim()) {
      toast.error('Template name, code, and message are required');
      return;
    }
    const unsupportedVariables = getUnsupportedBulkSmsVariables(draft.body);
    if (unsupportedVariables.length) {
      toast.error(`Unsupported bulk SMS variables: ${unsupportedVariables.join(', ')}`);
      return;
    }
    const values: SmsTemplateFormValues = {
      code: draft.code.trim().toLowerCase(),
      name: draft.name.trim(),
      body: draft.body.trim(),
      variables: extractSmsTemplateVariables(draft.body),
      isActive: draft.isActive,
    };
    try {
      if (template) {
        const { code: _code, ...body } = values;
        await updateTemplate({ id: template.id, body }).unwrap();
        toast.success('SMS template updated');
      } else {
        await createTemplate(values).unwrap();
        toast.success('SMS template created');
      }
      onSaved();
    } catch (error) {
      toast.error(getApplicationErrorMessage(error, '') || 'Failed to save SMS template');
    }
  };

  return {
    form,
    isEditing,
    isSaving: form.formState.isSubmitting,
    insertVariable: (variable: string) =>
      form.setValue('body', appendSmsVariable(form.getValues('body'), variable), {
        shouldDirty: true,
      }),
    onSubmit: (event?: React.BaseSyntheticEvent) => void form.handleSubmit(save)(event),
  };
}
