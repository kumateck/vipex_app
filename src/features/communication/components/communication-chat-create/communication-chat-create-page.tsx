import { Button } from '@/components/ui/button';
import { DualListTransfer } from '@/components/ui/dual-list-transfer';
import { FormPage, FormSection } from '@/shared/layout';
import { ChatCreateFields } from './components/chat-create-fields';
import { useChatCreateForm } from './hooks/use-chat-create-form';

/** New conversation or text/voice channel, with Cancel and Create in the fixed action bar. */
export function CommunicationChatCreateFields() {
  const form = useChatCreateForm();
  return (
    <FormPage
      title="Create Thread"
      description="Start a conversation or create a text/voice channel."
      back={{ to: '/communication/chat', label: 'Back to Threads' }}
      footerActions={
        <>
          <Button type="button" variant="outline" onClick={form.cancel}>
            Cancel
          </Button>
          <Button type="button" onClick={form.submit} disabled={!form.canSubmit}>
            {form.isBusy
              ? 'Creating...'
              : form.isConversation
                ? 'Create conversation'
                : 'Create channel'}
          </Button>
        </>
      }
    >
      <FormSection title="Thread Details">
        <ChatCreateFields form={form} />
      </FormSection>
      {form.showParticipants ? (
        <FormSection title="Participants" columns={1}>
          <DualListTransfer
            items={form.userTransferItems}
            selectedIds={form.participants.ids}
            onSelectedIdsChange={form.participants.setIds}
            leftTitle="Not In"
            rightTitle="In"
          />
        </FormSection>
      ) : null}
    </FormPage>
  );
}
