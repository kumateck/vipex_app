import { useWatch } from 'react-hook-form';
import type { SelfServiceGuidedFlow } from '../hooks/use-self-service-guided-flow';
import { SelfServiceChoiceStage } from './self-service-choice-stage';
import { SelfServiceContactStage } from './self-service-contact-stage';
import { SelfServiceDestinationStage } from './self-service-destination-stage';
import { SelfServiceGroupReviewStage } from './self-service-group-review-stage';
import { SelfServiceParcelStage } from './self-service-parcel-stage';
import { SelfServiceReceiverEntryStage } from './self-service-receiver-entry-stage';
import { SelfServiceReceiversStage } from './self-service-receivers-stage';
import { SelfServiceReviewStage } from './self-service-review-stage';

type SelfServiceStageContentProps = {
  flow: SelfServiceGuidedFlow;
  branchId: string;
  sessionToken: string;
};

/** Renders the current step of the single or multiple-receiver booking. */
export function SelfServiceStageContent({
  flow,
  branchId,
  sessionToken,
}: SelfServiceStageContentProps) {
  const { form, stage, goNext, goBack, receivers } = flow;
  const senderName = useWatch({ control: form.control, name: 'sender.fullname' }).trim();
  const session = { branchId, sessionToken };

  switch (stage) {
    case 'sender':
      return (
        <SelfServiceContactStage
          control={form.control}
          {...session}
          role="sender"
          onNext={goNext}
        />
      );
    case 'choice':
      return (
        <SelfServiceChoiceStage
          control={form.control}
          senderName={senderName}
          onBack={goBack}
          onNext={goNext}
        />
      );
    case 'receiver':
      return (
        <SelfServiceContactStage
          control={form.control}
          {...session}
          role="receiver"
          onBack={goBack}
          onNext={goNext}
        />
      );
    case 'destination':
      return (
        <SelfServiceDestinationStage
          control={form.control}
          {...session}
          onBack={goBack}
          onNext={goNext}
        />
      );
    case 'parcel':
      return <SelfServiceParcelStage control={form.control} onBack={goBack} onNext={goNext} />;
    case 'review':
      return (
        <SelfServiceReviewStage
          control={form.control}
          {...session}
          onBack={goBack}
          onNext={goNext}
          onEdit={flow.goToStage}
          onAddReceiver={flow.switchToMultiple}
          isSubmitting={flow.isSubmitting}
          quotaMessage={flow.quotaMessage}
        />
      );
    case 'receivers':
      return (
        <SelfServiceReceiversStage
          {...session}
          senderName={senderName}
          entries={receivers.entries}
          onAdd={flow.addReceiver}
          onEdit={flow.editReceiver}
          onRemove={receivers.remove}
          onSwitchToSingle={flow.switchToSingle}
          onBack={goBack}
          onNext={goNext}
        />
      );
    case 'receiver-entry':
      return (
        <SelfServiceReceiverEntryStage
          control={form.control}
          {...session}
          entries={receivers.entries}
          editingIndex={receivers.editingIndex}
          onBack={goBack}
          onNext={goNext}
        />
      );
    case 'group-review':
      return (
        <SelfServiceGroupReviewStage
          control={form.control}
          {...session}
          entries={receivers.entries}
          onEditSender={flow.editSender}
          onEditReceiver={flow.editReceiver}
          onBack={goBack}
          onNext={goNext}
          isSubmitting={flow.isSubmitting}
          quotaMessage={flow.quotaMessage}
        />
      );
  }
}
