import type { SubmitSelfServiceDraftResponse } from '../api/self-service-public.api';
import { useSelfServiceDestinationNames } from '../hooks/use-self-service-destination-names';
import type { SelfServiceReceiverEntry } from '../types/self-service-form.types';
import { SelfServiceSuccessScreen } from './self-service-success-screen';

type SelfServiceBookingSuccessProps = {
  branchId: string;
  branchName: string;
  sessionToken: string;
  submission: SubmitSelfServiceDraftResponse;
  entries: SelfServiceReceiverEntry[];
  onNewBooking: () => void;
};

/** Saved page for single and multiple-receiver submissions. */
export function SelfServiceBookingSuccess({
  branchId,
  branchName,
  sessionToken,
  submission,
  entries,
  onNewBooking,
}: SelfServiceBookingSuccessProps) {
  const names = useSelfServiceDestinationNames(branchId, sessionToken);
  const parcels = submission.drafts?.map((draft) => {
    const entry = entries[draft.position - 1];
    return {
      code: draft.draftId,
      receiverName: entry?.receiver.fullname.trim() ?? `Receiver ${draft.position}`,
      destinationName: (entry && names.get(entry.destinationBranchId)) ?? '—',
    };
  });

  return (
    <SelfServiceSuccessScreen
      branchName={branchName}
      bookingsCompleted={submission.bookingsCompleted}
      bookingCode={submission.draftId}
      bookingCooldownUntil={submission.bookingCooldownUntil}
      onNewBooking={submission.nextSession ? onNewBooking : undefined}
      groupId={submission.groupId}
      parcels={parcels}
    />
  );
}
