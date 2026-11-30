import type { StickerPaymentStatus } from '@/shared/printing';

export type ThermalStickerOrientation = 'landscape' | 'portrait';

export type ThermalStickerTemplateProps = {
  bookingCode: string;
  issuedAtLabel: string;
  duplicate?: boolean;
  printedByName?: string | null;
  printedByBranchName?: string | null;
  printedByLocationName?: string | null;
  parcelDetails: string;
  parcelContent?: string | null;
  senderName: string;
  senderTelephone: string;
  senderTelephone2?: string | null;
  receiverName: string;
  receiverTelephone: string;
  receiverTelephone2?: string | null;
  callSender?: boolean;
  homeDeliveryRequested?: boolean;
  sourceBranchName?: string | null;
  destinationBranchName: string;
  destinationLocationName: string;
  toBePaidCedis?: number;
  paymentStatusLabel?: StickerPaymentStatus;
  qrValue: string;
  formatMoney: (amount: number) => string;
  orientation?: ThermalStickerOrientation;
};

export type PreparedThermalStickerTemplateProps = {
  issuedAtLabel: string;
  duplicate?: boolean;
  printedByName?: string | null;
  printedByBranchName?: string | null;
  printedByLocationName?: string | null;
  senderName: string;
  senderTelephones: string;
  receiverName: string;
  receiverTelephones: string;
  callSender?: boolean;
  homeDeliveryRequested?: boolean;
  sourceBranchName?: string | null;
  destinationBranchName: string;
  destinationLocationName: string;
  parcelContent?: string | null;
  parcelDetails: string;
  statusLabel: string;
  statusAmountLabel?: string;
  hasToBePaid: boolean;
  qrValue: string;
};
