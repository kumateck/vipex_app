import { ParcelStatus } from '@/db/schemas/enums';

export const CALL_RESULT_LABELS = {
  missed: 'Missed',
  unavailable: 'Unavailable',
  picked: 'Picked up',
} as const;

export type CallResult = keyof typeof CALL_RESULT_LABELS;
export type CallDisposition = 'follow_up' | 'pickup' | 'delivery' | 'keep_current';
export type ArrivalAction = 'send_sms' | 'follow_up';

/** Call queue tabs: no call result saved yet, or at least one saved call. */
export type CallContactState = 'uncontacted' | 'contacted';

export const ARRIVAL_ACTION_LABELS = {
  send_sms: 'Send arrival SMS and keep for follow-up',
  follow_up: 'Keep for follow-up',
} satisfies Record<ArrivalAction, string>;

export const CALL_DISPOSITION_LABELS = {
  follow_up: 'Keep for follow-up',
  pickup: 'Office pickup',
  delivery: 'Home delivery',
};

export const IN_PROGRESS_CALL_DISPOSITION_LABELS = {
  follow_up: CALL_DISPOSITION_LABELS.follow_up,
  keep_current: 'Close call and keep delivery status',
};

export const CALL_RESPONSE_MAX_LENGTH = 1000;

export type CallAttemptInput = {
  callResult: CallResult;
  arrivalAction?: ArrivalAction;
  sendSms?: boolean;
  sendEmail?: boolean;
  outcome?: CallDisposition;
  responseNote?: string;
  expectedAttemptId?: string;
};

export type CallCenterAttempt = {
  id: string;
  result: CallResult;
  note: string | null;
  arrivalAction: ArrivalAction | null;
  sendSms?: boolean;
  sendEmail?: boolean;
  outcome: CallDisposition | null;
  attemptedAt: string;
  actorUserId?: string;
};

export const MAX_BULK_CALLS = 100;
export type BulkCallAttemptInput = Omit<CallAttemptInput, 'expectedAttemptId'> & {
  confirmedSimilar: true;
  parcels: { parcelId: string; expectedAttemptId?: string }[];
};

export const CALL_DISPOSITION_STATUSES = [
  ParcelStatus.ARRIVED_AT_DESTINATION,
  ParcelStatus.CUSTOMER_CONTACTED,
  ParcelStatus.RETURNED_TO_OFFICE,
  ParcelStatus.AWAITING_PICKUP,
  ParcelStatus.HOME_DELIVERY_REQUESTED,
];

export const CALLABLE_PARCEL_STATUSES = [
  ...CALL_DISPOSITION_STATUSES,
  ParcelStatus.ADDRESS_COLLECTED,
  ParcelStatus.DISPATCHED,
  ParcelStatus.RIDER_GIVEN_PARCEL_TO_CUSTOMER,
];

export function canChangeCallDisposition(status: number) {
  return CALL_DISPOSITION_STATUSES.includes(status);
}

export function canSendCallArrivalSms(parcel: {
  status: number;
  callCenterAttempt?: CallCenterAttempt | null;
  callCenterCalledAt?: Date | string | null;
}) {
  return (
    !parcel.callCenterCalledAt &&
    canChangeCallDisposition(parcel.status) &&
    (parcel.callCenterAttempt?.result === 'missed' ||
      parcel.callCenterAttempt?.result === 'unavailable')
  );
}
