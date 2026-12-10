import { getErrorMessage as getApplicationErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useEffect, useRef } from 'react';
import { useWatch } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { z } from 'zod';
import { useEntityForm } from '@/shared/forms';
import {
  useCreateNotificationCampaignMutation,
  useListNotificationTemplateOptionsQuery,
} from '../api/notification-hub.api';

export const NO_TEMPLATE = '__none__';

const campaignFormSchema = z.object({
  name: z.string(),
  eventCode: z.string(),
  channel: z.string(),
  audienceType: z.string(),
  templateId: z.string(),
  subjectOverride: z.string(),
  bodyOverride: z.string(),
  scheduledAt: z.date().optional(),
});
export type CampaignFormValues = z.infer<typeof campaignFormSchema>;

const DEFAULTS: CampaignFormValues = {
  name: '',
  eventCode: '',
  channel: 'sms',
  audienceType: 'customers_all',
  templateId: NO_TEMPLATE,
  subjectOverride: '',
  bodyOverride: '',
  scheduledAt: undefined,
};

/** Create campaign: same checks and payload as before; changing channel clears the template. */
export function useNotificationCampaignCreate() {
  const navigate = useNavigate();
  const form = useEntityForm({ schema: campaignFormSchema, defaultValues: DEFAULTS });
  const channel = useWatch({ control: form.control, name: 'channel' });
  const [createCampaign] = useCreateNotificationCampaignMutation();
  const { data: templateOptions = [] } = useListNotificationTemplateOptionsQuery({ channel });

  const previousChannel = useRef(channel);
  useEffect(() => {
    if (previousChannel.current === channel) return;
    previousChannel.current = channel;
    form.setValue('templateId', NO_TEMPLATE);
  }, [channel, form]);

  const backToList = () => navigate('/notification-hub/campaigns');

  const submit = async (values: CampaignFormValues) => {
    const fail = (message: string): never => {
      toast.error(message);
      throw new Error(message);
    };
    if (!values.name.trim()) fail('Campaign name is required');
    if (values.templateId === NO_TEMPLATE && !values.bodyOverride.trim()) {
      fail('Provide a template or body override');
    }
    try {
      await createCampaign({
        name: values.name.trim(),
        eventCode: values.eventCode.trim() || null,
        channel: values.channel,
        templateId: values.templateId === NO_TEMPLATE ? null : values.templateId,
        subjectOverride: values.subjectOverride.trim() || null,
        bodyOverride: values.bodyOverride.trim() || null,
        audienceType: values.audienceType,
        scheduledAt: values.scheduledAt ? values.scheduledAt.toISOString() : null,
      }).unwrap();
    } catch (error) {
      fail(getApplicationErrorMessage(error, '') || 'Failed to create campaign');
    }
    toast.success('Campaign created');
    backToList();
  };

  return {
    form,
    templateOptions,
    backToList,
    onSubmit: (event?: React.BaseSyntheticEvent) =>
      void form
        .handleSubmit(submit)(event)
        .catch(() => undefined),
  };
}
