import { MessageCircle } from 'lucide-react';
import { useMemo } from 'react';
import { FormProvider } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FormFields, type FormFieldConfig } from '@/shared/forms';
import { StatusBadge } from '@/shared/layout';
import { useWhatsAppProviderForm } from '../../hooks';
import type { WhatsAppProviderFormValues, WhatsAppSettings } from '../../types';
import { secretPlaceholder } from '../../utils';

type Field = FormFieldConfig<WhatsAppProviderFormValues>;

export function WhatsAppProviderCard({
  settings,
  canManage,
}: {
  settings: WhatsAppSettings;
  canManage: boolean;
}) {
  const { provider, availability, webhookUrl } = settings;
  const { form, isSaving, onSubmit } = useWhatsAppProviderForm(provider);

  const fields = useMemo<Field[]>(() => {
    const secret = (
      name: Field['name'],
      label: string,
      placeholder: string,
      description?: string,
    ) =>
      ({
        name,
        label,
        type: 'password',
        autoComplete: 'new-password',
        placeholder,
        description,
      }) as Field;
    return [
      { name: 'phoneNumberId', label: 'Phone number ID', type: 'text', required: true },
      { name: 'wabaId', label: 'WhatsApp Business Account ID', type: 'text' },
      secret(
        'accessToken',
        'Permanent access token',
        secretPlaceholder(provider.hasAccessToken, provider.accessTokenSource),
      ),
      { name: 'apiVersion', label: 'Graph API version', type: 'text', placeholder: 'v24.0' },
      secret(
        'appSecret',
        'App secret',
        secretPlaceholder(provider.hasAppSecret),
        'Used to verify delivery-status webhooks.',
      ),
      secret(
        'webhookVerifyToken',
        'Webhook verify token',
        secretPlaceholder(provider.hasWebhookVerifyToken),
        `Webhook URL: ${webhookUrl}`,
      ),
      { name: 'isActive', label: 'Use WhatsApp for this company', type: 'checkbox', span: 'full' },
    ];
  }, [provider, webhookUrl]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-2">
          <MessageCircle aria-hidden="true" className="size-5" />
          WhatsApp Cloud API
          <StatusBadge tone={availability.configured ? 'success' : 'neutral'}>
            {availability.configured ? 'Ready' : 'Not configured'}
          </StatusBadge>
        </CardTitle>
        <CardDescription>
          Credentials from Meta WhatsApp Manager. Secrets are write-only: they are never shown again
          after saving.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <FormProvider {...form}>
          <form noValidate className="space-y-4" onSubmit={onSubmit}>
            <FormFields fields={fields} disabled={!canManage || isSaving} />
            {canManage ? (
              <div className="flex justify-end">
                <Button type="submit" disabled={isSaving}>
                  {isSaving ? 'Saving...' : 'Save provider'}
                </Button>
              </div>
            ) : null}
          </form>
        </FormProvider>
      </CardContent>
    </Card>
  );
}
