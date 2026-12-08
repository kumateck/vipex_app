import type { CallAttemptInput, CallDisposition } from '@/shared/shipments/call-center-attempt';

export type ContactOutcome = CallDisposition;

export type CallCenterQueueMode = 'assigned' | 'addresses';

export type SaveCallOutcomeInput = CallAttemptInput & {
  parcelId: string;
  outcome?: ContactOutcome;
  sendSms: boolean;
  sendEmail: boolean;
  existingSecondReceiverId: string | null;
  secondReceiver: { fullname: string; telephone: string } | null;
};
