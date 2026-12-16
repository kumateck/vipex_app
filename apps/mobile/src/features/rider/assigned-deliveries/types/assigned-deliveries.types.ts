export type AssignedDeliveryAction = 'delivered' | 'returned';

export type RiderSecondReceiverInput = { fullname: string; telephone: string };

export type RiderSecondReceiver = {
  secondReceiverId: string;
  secondReceiverName: string;
  secondReceiverPhone: string;
};

export type DeliveryHandoverInput = {
  signatureImage: string;
  /** Omitted when the destination branch has pickup OTP disabled. */
  receiverOtpVerificationToken?: string;
  principalAmountCedis: number;
  deliveryFeeAmountCedis: number;
  secondReceiverId?: string;
  handoverTarget: 'main' | 'second';
};

export type ActiveDeliveryAction = {
  parcelId: string;
  type: AssignedDeliveryAction;
} | null;
