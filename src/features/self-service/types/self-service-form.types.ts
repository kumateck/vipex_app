import type { Path } from 'react-hook-form';

export type SelfServiceContactFormValues = {
  fullname: string;
  phone: string;
  phone2: string;
  // Hidden: set only when the phone lookup finds an exact existing-customer
  // match. Never rendered - carried through to submission so the agent-side
  // completion can attach the exact customer record.
  customerId: string;
};

export type SelfServiceMode = 'single' | 'multiple';

/** One saved receiver of a multiple-receiver booking: their contact, destination and parcel. */
export type SelfServiceReceiverEntry = {
  receiver: SelfServiceContactFormValues;
  destinationBranchId: string;
  parcelContent: string;
  parcelValue: string;
};

export type SelfServiceBookingFormValues = {
  /** Chosen after the sender step; empty until the customer picks. */
  mode: '' | SelfServiceMode;
  sender: SelfServiceContactFormValues;
  receiver: SelfServiceContactFormValues;
  destinationBranchId: string;
  parcelContent: string;
  parcelValue: string;
  acceptedTerms: boolean;
};

export const createInitialSelfServiceFormValues = (): SelfServiceBookingFormValues => ({
  mode: '',
  sender: { fullname: '', phone: '', phone2: '', customerId: '' },
  receiver: { fullname: '', phone: '', phone2: '', customerId: '' },
  destinationBranchId: '',
  parcelContent: '',
  parcelValue: '',
  acceptedTerms: false,
});

/** Steps of the single-receiver path, in order (also its progress bar). */
export const SELF_SERVICE_STAGES = [
  'sender',
  'choice',
  'receiver',
  'destination',
  'parcel',
  'review',
] as const;

/** Progress steps of the multiple-receiver path; `receiver-entry` shows as `receivers`. */
export const SELF_SERVICE_GROUP_STAGES = ['sender', 'choice', 'receivers', 'group-review'] as const;

export type SelfServiceStage =
  | (typeof SELF_SERVICE_STAGES)[number]
  | (typeof SELF_SERVICE_GROUP_STAGES)[number]
  | 'receiver-entry';

export const SELF_SERVICE_STAGE_LABELS: Record<SelfServiceStage, string> = {
  sender: 'Sender',
  choice: 'Receivers',
  receiver: 'Receiver',
  destination: 'Destination',
  parcel: 'Parcel',
  review: 'Review',
  receivers: 'Receivers',
  'receiver-entry': 'Receivers',
  'group-review': 'Review',
};

/** Fields one receiver entry needs, shared by the single path and the receiver editor. */
export const SELF_SERVICE_ENTRY_FIELDS: Path<SelfServiceBookingFormValues>[] = [
  'receiver.phone',
  'receiver.fullname',
  'receiver.phone2',
  'destinationBranchId',
  'parcelContent',
  'parcelValue',
];

export const SELF_SERVICE_STAGE_FIELDS: Record<
  SelfServiceStage,
  Path<SelfServiceBookingFormValues>[]
> = {
  sender: ['sender.phone', 'sender.fullname', 'sender.phone2'],
  choice: ['mode'],
  receiver: ['receiver.phone', 'receiver.fullname', 'receiver.phone2'],
  destination: ['destinationBranchId'],
  parcel: ['parcelContent', 'parcelValue'],
  review: ['acceptedTerms'],
  receivers: [],
  'receiver-entry': SELF_SERVICE_ENTRY_FIELDS,
  'group-review': ['acceptedTerms'],
};
