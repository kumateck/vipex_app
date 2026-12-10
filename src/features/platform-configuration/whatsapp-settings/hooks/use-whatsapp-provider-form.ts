import { toast } from 'sonner';
import { z } from 'zod';
import { useEntityForm } from '@/shared/forms';
import { useSaveWhatsAppProviderMutation } from '../services';
import type { WhatsAppProviderFormValues, WhatsAppProviderSettings } from '../types';
import { getWhatsAppSettingsErrorMessage } from '../utils';

const providerFormSchema = z.object({
  phoneNumberId: z.string(),
  wabaId: z.string(),
  apiVersion: z.string(),
  accessToken: z.string(),
  appSecret: z.string(),
  webhookVerifyToken: z.string(),
  isActive: z.boolean(),
});

function toFormValues(provider?: WhatsAppProviderSettings): WhatsAppProviderFormValues {
  return {
    phoneNumberId: provider?.phoneNumberId ?? '',
    wabaId: provider?.wabaId ?? '',
    apiVersion: provider?.apiVersion ?? '',
    // Secrets are write-only: blank means "keep the stored value".
    accessToken: '',
    appSecret: '',
    webhookVerifyToken: '',
    isActive: provider?.exists ? provider.isActive : true,
  };
}

/** WhatsApp provider form; same check, payload and toasts as before. Secrets clear after save. */
export function useWhatsAppProviderForm(provider?: WhatsAppProviderSettings) {
  const form = useEntityForm({ schema: providerFormSchema, defaultValues: toFormValues(provider) });
  const [save] = useSaveWhatsAppProviderMutation();

  const submit = async (values: WhatsAppProviderFormValues) => {
    if (!values.phoneNumberId.trim()) {
      toast.error('Phone number ID is required');
      return;
    }
    try {
      await save(values).unwrap();
      form.reset({ ...values, accessToken: '', appSecret: '', webhookVerifyToken: '' });
      toast.success('WhatsApp provider saved');
    } catch (error) {
      toast.error(getWhatsAppSettingsErrorMessage(error, 'Failed to save WhatsApp provider'));
    }
  };

  return {
    form,
    isSaving: form.formState.isSubmitting,
    onSubmit: (event?: React.BaseSyntheticEvent) => void form.handleSubmit(submit)(event),
  };
}
