import { useWatch, type Control } from 'react-hook-form';
import { UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { sanitizeString } from '@/lib/utils';
import { useListSelfServiceDestinationBranchesQuery } from '../api/self-service-public.api';
import { SelfServiceStageShell } from './self-service-stage-shell';
import type {
  SelfServiceBookingFormValues,
  SelfServiceStage,
} from '../types/self-service-form.types';
import { SelfServiceTermsConsent } from './self-service-terms';
import { ReviewRow, ReviewSection } from './self-service-review-section';

type SelfServiceReviewStageProps = {
  control: Control<SelfServiceBookingFormValues>;
  branchId: string;
  sessionToken: string;
  onBack: () => void;
  onNext: () => void;
  onEdit: (stage: SelfServiceStage) => void;
  isSubmitting: boolean;
  quotaMessage?: string;
  /** Turns this booking into a multiple-receiver booking with this receiver as receiver 1. */
  onAddReceiver?: () => void;
};

export function SelfServiceReviewStage({
  control,
  branchId,
  sessionToken,
  onBack,
  onNext,
  onEdit,
  isSubmitting,
  quotaMessage,
  onAddReceiver,
}: SelfServiceReviewStageProps) {
  const values = useWatch({ control });
  const destinationBranchId = sanitizeString(values.destinationBranchId);

  const { data: branchOptions = [] } = useListSelfServiceDestinationBranchesQuery(
    { sourceBranchId: branchId, sessionToken },
    { skip: !branchId || !sessionToken },
  );
  const destinationBranchName =
    branchOptions.find((branch) => branch.id === destinationBranchId)?.name ?? '—';
  return (
    <SelfServiceStageShell
      title="Review your booking"
      description="Make sure everything looks right before you confirm."
      onBack={onBack}
      onNext={onNext}
      nextLabel="Confirm Parcel"
      isSubmitting={isSubmitting}
    >
      <div className="space-y-3.5">
        <ReviewSection title="Sender" onEdit={() => onEdit('sender')}>
          <ReviewRow label="Name" value={sanitizeString(values.sender?.fullname) || '—'} />
          <ReviewRow label="Phone" value={sanitizeString(values.sender?.phone) || '—'} />
          {sanitizeString(values.sender?.phone2) ? (
            <ReviewRow label="Backup phone" value={sanitizeString(values.sender?.phone2)} />
          ) : null}
        </ReviewSection>

        <ReviewSection title="Receiver" onEdit={() => onEdit('receiver')}>
          <ReviewRow label="Name" value={sanitizeString(values.receiver?.fullname) || '—'} />
          <ReviewRow label="Phone" value={sanitizeString(values.receiver?.phone) || '—'} />
          {sanitizeString(values.receiver?.phone2) ? (
            <ReviewRow label="Backup phone" value={sanitizeString(values.receiver?.phone2)} />
          ) : null}
        </ReviewSection>

        <ReviewSection title="Destination" onEdit={() => onEdit('destination')}>
          <ReviewRow label="Branch" value={destinationBranchName} />
        </ReviewSection>

        <ReviewSection title="Parcel" onEdit={() => onEdit('parcel')}>
          <ReviewRow label="Contents" value={sanitizeString(values.parcelContent) || '—'} />
          <ReviewRow label="Value" value={`GH₵${sanitizeString(values.parcelValue) || '0'}`} />
        </ReviewSection>

        {onAddReceiver ? (
          <Button
            type="button"
            variant="outline"
            onClick={onAddReceiver}
            disabled={isSubmitting}
            className="h-12 w-full gap-2 rounded-xl border-dashed border-white/25 bg-transparent text-[#ff8087] hover:bg-white/[0.05] hover:text-[#ff9ca1]"
          >
            <UserPlus className="size-4" />
            Add another receiver
          </Button>
        ) : null}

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
