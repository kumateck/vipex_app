import { useWatch, type Control } from 'react-hook-form';
import { SELF_SERVICE_MAX_RECEIVERS } from '@/shared/self-service/limits';
import { SelfServiceContactFields } from './self-service-contact-fields';
import { SelfServiceDestinationField } from './self-service-destination-field';
import { SelfServiceParcelFields } from './self-service-parcel-fields';
import { SelfServiceStageShell } from './self-service-stage-shell';
import type {
  SelfServiceBookingFormValues,
  SelfServiceReceiverEntry,
} from '../types/self-service-form.types';
import { findDuplicateReceiver } from '../utils/self-service-receiver-entry';

type SelfServiceReceiverEntryStageProps = {
  control: Control<SelfServiceBookingFormValues>;
  branchId: string;
  sessionToken: string;
  entries: SelfServiceReceiverEntry[];
  editingIndex: number | null;
  onBack: () => void;
  onNext: () => void;
};

function SectionLabel({ children }: { children: string }) {
  return (
    <p className="pt-2 text-xs font-semibold uppercase tracking-[0.16em] text-white/45">
      {children}
    </p>
  );
}

/** One screen for a receiver, their destination and their parcel. */
export function SelfServiceReceiverEntryStage({
  control,
  branchId,
  sessionToken,
  entries,
  editingIndex,
  onBack,
  onNext,
}: SelfServiceReceiverEntryStageProps) {
  const phone = useWatch({ control, name: 'receiver.phone' });
  const position = (editingIndex ?? entries.length) + 1;
  const duplicateOf = findDuplicateReceiver(entries, phone, editingIndex);

  return (
    <SelfServiceStageShell
      title={`Receiver ${position}`}
      description={`Up to ${SELF_SERVICE_MAX_RECEIVERS} receivers, each with their own destination and parcel.`}
      onBack={onBack}
      onNext={onNext}
      nextLabel={editingIndex === null ? 'Save receiver' : 'Save changes'}
    >
      <div className="space-y-5">
        <SectionLabel>Receiver</SectionLabel>
        <SelfServiceContactFields
          control={control}
          branchId={branchId}
          sessionToken={sessionToken}
          namePrefix="receiver"
          phoneLabel="Receiver Phone Number"
          fullnameLabel="Receiver's Name"
          fullnamePlaceholder="e.g. Ama Owusu"
          phoneRequiredMessage="Receiver phone number is required"
          newCustomerIntro="We don't have this number yet. What's the receiver's name?"
        />
        {duplicateOf ? (
          <p role="status" className="text-sm text-amber-200/80">
            This receiver is already in your list as receiver {duplicateOf}. You can still add
            another parcel for them.
          </p>
        ) : null}
        <SectionLabel>Destination</SectionLabel>
        <SelfServiceDestinationField
          control={control}
          branchId={branchId}
          sessionToken={sessionToken}
        />
        <SectionLabel>Parcel</SectionLabel>
        <SelfServiceParcelFields control={control} autoFocus={false} />
      </div>
    </SelfServiceStageShell>
  );
}
