import type { Control } from 'react-hook-form';
import { SelfServiceDestinationField } from './self-service-destination-field';
import { SelfServiceStageShell } from './self-service-stage-shell';
import type { SelfServiceBookingFormValues } from '../types/self-service-form.types';

type SelfServiceDestinationStageProps = {
  control: Control<SelfServiceBookingFormValues>;
  branchId: string;
  sessionToken: string;
  onBack?: () => void;
  onNext: () => void;
};

export function SelfServiceDestinationStage({
  control,
  branchId,
  sessionToken,
  onBack,
  onNext,
}: SelfServiceDestinationStageProps) {
  return (
    <SelfServiceStageShell
      title="Where is this parcel going?"
      description="Choose the destination branch."
      onBack={onBack}
      onNext={onNext}
    >
      <div className="space-y-5">
        <SelfServiceDestinationField
          control={control}
          branchId={branchId}
          sessionToken={sessionToken}
        />
      </div>
    </SelfServiceStageShell>
  );
}
