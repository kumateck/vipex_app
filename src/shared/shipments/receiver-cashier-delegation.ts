export type ReceiverDelegationMode = 'assist' | 'cover';

export type ReceiverHandoverDelegation = {
  id: string;
  mode: ReceiverDelegationMode;
  ownerId: string;
  delegateId: string;
  sessionId: string;
};

export type ReceiverDelegationWork = {
  parcelId: string;
  bookingCode: string;
  delegateName: string;
  sessionId: string;
  state: 'prepared' | 'confirmed' | 'cancelled';
  amountPsw: number;
  workedAt: string;
};

export type ReceiverDelegationOverview = {
  sessionId: string | null;
  eligible: Array<{ id: string; fullname: string }>;
  assigned: Array<{ id: string; delegateName: string; mode: ReceiverDelegationMode }>;
  workingFor: Array<{ id: string; ownerName: string; mode: ReceiverDelegationMode }>;
  work: ReceiverDelegationWork[];
};
