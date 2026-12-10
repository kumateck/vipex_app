import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PageError, PageHeader, PageShell } from '@/shared/layout';
import { useCompanySmsSettings } from '../../hooks';
import { useSmsDefinitionsManager } from '../../hooks';
import { BulkSmsDialog, SmsEventDefinitionDialog, SmsTemplateDialog } from '../../dialogs';
import type { CompanySmsEventDefinition } from '../../types';
import { DefaultSmsProviderCard } from './default-sms-provider-card';
import { BulkSmsCard } from './bulk-sms-card';
import { SmsDefinitionsListCard } from './sms-definitions-list-card';

const EMPTY_EVENTS: CompanySmsEventDefinition[] = [];

export function SmsSettingsPage() {
  const settings = useCompanySmsSettings();
  const events = settings.data?.events ?? EMPTY_EVENTS;
  const manager = useSmsDefinitionsManager(events);

  return (
    <PageShell>
      <PageHeader
        title="SMS Configuration"
        description="Configure the company-wide provider and every transactional SMS dispatched by the platform."
      />
      {settings.error ? (
        <PageError error={settings.error} onRetry={() => void settings.refetch()} />
      ) : null}
      <Tabs defaultValue="provider" className="w-full">
        <TabsList>
          <TabsTrigger value="provider">Provider</TabsTrigger>
          <TabsTrigger value="definitions">SMS Definitions</TabsTrigger>
          <TabsTrigger value="bulk">Bulk SMS</TabsTrigger>
        </TabsList>

        <TabsContent value="provider" className="pt-2">
          <DefaultSmsProviderCard
            settings={settings.data}
            isLoading={settings.isLoading}
            canManage={settings.canManageProviders}
            selectedProviderKey={settings.selectedProviderKey}
            isDirty={settings.isProviderDirty}
            isSaving={settings.isSavingProvider}
            onProviderChange={settings.setSelectedProviderKey}
            onSave={settings.saveDefaultProvider}
            providerBalance={settings.providerBalance}
            isLoadingProviderBalance={settings.isLoadingProviderBalance}
            providerBalanceError={settings.providerBalanceError}
          />
        </TabsContent>

        <TabsContent value="definitions" className="pt-2">
          <SmsDefinitionsListCard
            events={events}
            templates={manager.reusableTemplates}
            isLoading={settings.isLoading || manager.isLoadingTemplates}
            canManage={settings.canManageTemplates}
            onAdd={manager.openNewTemplate}
            onEditEvent={manager.openEventEditor}
            onEditTemplate={manager.openTemplateEditor}
          />
        </TabsContent>

        <TabsContent value="bulk" className="pt-2">
          <BulkSmsCard canCreate={settings.canCreateBulkSms} onCreate={manager.openBulkSms} />
        </TabsContent>
      </Tabs>

      {manager.eventToEdit ? (
        <SmsEventDefinitionDialog event={manager.eventToEdit} onClose={manager.closeEventEditor} />
      ) : null}
      {manager.isAddingTemplate || manager.templateToEdit ? (
        <SmsTemplateDialog
          key={manager.templateToEdit?.id ?? 'new'}
          template={manager.templateToEdit}
          onClose={manager.closeTemplateEditor}
        />
      ) : null}
      <BulkSmsDialog
        key={String(manager.isBulkSmsOpen)}
        open={manager.isBulkSmsOpen}
        templates={manager.reusableTemplates}
        onOpenChange={manager.setIsBulkSmsOpen}
      />
    </PageShell>
  );
}
