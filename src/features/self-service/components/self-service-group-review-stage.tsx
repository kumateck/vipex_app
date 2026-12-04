import { useWatch, type Control } from 'react-hook-form';
import { Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { sanitizeString } from '@/lib/utils';
import { useSelfServiceDestinationNames } from '../hooks/use-self-service-destination-names';
import type {
  SelfServiceBookingFormValues,
  SelfServiceReceiverEntry,
} from '../types/self-service-form.types';
import { SelfServiceReceiverCard } from './self-service-receiver-card';
import { ReviewRow, ReviewSection } from './self-service-review-section';
import { SelfServiceStageShell } from './self-service-stage-shell';
import { SelfServiceTermsConsent } from './self-service-terms';

type SelfServiceGroupReviewStageProps = {
  control: Control<SelfServiceBookingFormValues>;
  branchId: string;
  sessionToken: string;
  entries: SelfServiceReceiverEntry[];
  onEditSender: () => void;
  onEditReceiver: (index: number) => void;
  onBack: () => void;
  onNext: () => void;
  isSubmitting: boolean;
  quotaMessage?: string;
};

/** Review of every receiver before the one confirmation that saves them all. */
export function SelfServiceGroupReviewStage({
  control,
  branchId,
  sessionToken,
  entries,
  onEditSender,
  onEditReceiver,
  onBack,
  onNext,
  isSubmitting,
  quotaMessage,
}: SelfServiceGroupReviewStageProps) {
  const sender = useWatch({ control, name: 'sender' });
  const names = useSelfServiceDestinationNames(branchId, sessionToken);

  return (
    <SelfServiceStageShell
      title={`Check ${entries.length} parcels`}
      description="Make sure every receiver and parcel looks right before you confirm."
      onBack={onBack}
      onNext={onNext}
      nextLabel={`Confirm ${entries.length} parcels`}
      isSubmitting={isSubmitting}
    >
      <div className="space-y-3.5">
        <ReviewSection title="Sender" onEdit={onEditSender}>
          <ReviewRow label="Name" value={sanitizeString(sender?.fullname) || '—'} />
          <ReviewRow label="Phone" value={sanitizeString(sender?.phone) || '—'} />
          {sanitizeString(sender?.phone2) ? (
            <ReviewRow label="Backup phone" value={sanitizeString(sender?.phone2)} />
          ) : null}
        </ReviewSection>

        {entries.map((entry, index) => (
          <SelfServiceReceiverCard
            key={`${index}-${entry.receiver.phone}`}
            entry={entry}
            position={index + 1}
            destinationName={names.get(entry.destinationBranchId) ?? '—'}
            actions={
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={isSubmitting}
                className="h-8 gap-1 rounded-full px-3 text-xs text-[#ff8087] hover:bg-white/10 hover:text-[#ff9ca1]"
                aria-label={`Edit receiver ${index + 1}`}
                onClick={() => onEditReceiver(index)}
              >
                <Pencil className="h-3 w-3" /> Edit
              </Button>
            }
          />
        ))}

        <SelfServiceTermsConsent control={control} />
        {quotaMessage ? (
          <p role="alert" className="text-sm text-[#ff9ca1]">
            {quotaMessage}
          </p>
        ) : null}
      </div>
    </SelfServiceStageShell>
  );
}
