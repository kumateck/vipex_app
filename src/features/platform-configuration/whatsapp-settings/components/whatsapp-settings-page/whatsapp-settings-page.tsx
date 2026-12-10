import { useCallback, useState } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PageError, PageHeader, PageShell } from '@/shared/layout';
import { WhatsAppTemplateDialog } from '../../dialogs';
import { useWhatsAppSettings } from '../../hooks';
import type { WhatsAppEventTemplate } from '../../types';
import { WhatsAppProviderCard } from './whatsapp-provider-card';
import { WhatsAppTemplatesCard } from './whatsapp-templates-card';
import { WhatsAppTestCard } from './whatsapp-test-card';

export function WhatsAppSettingsPage() {
  const settings = useWhatsAppSettings();
  const [eventToEdit, setEventToEdit] = useState<WhatsAppEventTemplate | null>(null);
  const closeEditor = useCallback(() => setEventToEdit(null), []);

  let body: React.ReactNode;
  if (settings.error) {
    body = <PageError error={settings.error} onRetry={() => void settings.refetch()} />;
  } else if (settings.isLoading || !settings.data) {
    body = <Skeleton aria-busy="true" className="h-64 w-full" />;
  } else {
    body = (
      <Tabs defaultValue="provider" className="w-full">
        <TabsList>
          <TabsTrigger value="provider">Provider</TabsTrigger>
          <TabsTrigger value="templates">Templates</TabsTrigger>
        </TabsList>
        <TabsContent value="provider" className="space-y-layout pt-2">
          <WhatsAppProviderCard
            key={settings.data.provider.updatedAt ?? 'new'}
            settings={settings.data}
            canManage={settings.canManageProvider}
          />
          {settings.canManageProvider && settings.data.provider.exists ? (
            <WhatsAppTestCard events={settings.data.events} />
          ) : null}
        </TabsContent>
        <TabsContent value="templates" className="pt-2">
          <WhatsAppTemplatesCard
            events={settings.data.events}
            canManage={settings.canManageTemplates}
            onEdit={setEventToEdit}
          />
        </TabsContent>
      </Tabs>
    );
  }

  return (
    <PageShell>
      <PageHeader
        title="WhatsApp Settings"
        description="Connect the company WhatsApp Business number used for pickup OTPs and digital receipts."
      />
      {body}
      {eventToEdit ? <WhatsAppTemplateDialog event={eventToEdit} onClose={closeEditor} /> : null}
    </PageShell>
  );
}
