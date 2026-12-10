import { memo } from 'react';
import { StackedCell } from '@/shared/datatable';
import { CallSenderBadge } from '../call-sender-badge';
import { ParcelStorageFeeBadge } from '../parcel-storage-fee-badge';
import { formatPhones } from './format-phones';

/** Party fields a parcel row may carry. Rows without a field simply omit that line. */
export interface ParcelCustomerFields {
  receiverName?: string | null;
  receiverPhone?: string | null;
  receiverPhone2?: string | null;
  secondReceiverName?: string | null;
  secondReceiverPhone?: string | null;
  secondReceiverPhone2?: string | null;
  senderName?: string | null;
  senderPhone?: string | null;
  senderPhone2?: string | null;
  relatedStaffNameSnapshot?: string | null;
  callSender?: boolean | null;
  homeDeliveryRequested?: boolean | null;
  storageChargePsw?: number | null;
}

export interface ParcelCustomerCellProps {
  parcel: ParcelCustomerFields;
  /** Hide the sender lines on views where the sender is not relevant (for example rider lists). */
  showSender?: boolean;
  /** Show the second receiver when the row has one. */
  showSecondReceiver?: boolean;
  /** Show "Home delivery" under the lines when it was requested. */
  showHomeDelivery?: boolean;
  /** Show the storage fee badge (off where the booking column already shows it). */
  showStorageFee?: boolean;
}

/** Customer group: receiver and telephone, then sender and telephone, as labelled lines. */
export const ParcelCustomerCell = memo(function ParcelCustomerCell({
  parcel,
  showSender = true,
  showSecondReceiver = false,
  showHomeDelivery = false,
  showStorageFee = false,
}: ParcelCustomerCellProps) {
  const homeDelivery = showHomeDelivery && parcel.homeDeliveryRequested;
  const footer =
    homeDelivery || showStorageFee ? (
      <>
        {homeDelivery ? <p className="text-sm font-bold">Home delivery</p> : null}
        {showStorageFee ? (
          <ParcelStorageFeeBadge storageChargePsw={parcel.storageChargePsw} />
        ) : null}
      </>
    ) : null;
  return (
    <StackedCell
      lines={[
        {
          label: 'Receiver',
          value: parcel.receiverName,
          strong: true,
          adornment: <CallSenderBadge callSender={parcel.callSender} />,
        },
        { label: 'Telephone', value: formatPhones(parcel.receiverPhone, parcel.receiverPhone2) },
        parcel.relatedStaffNameSnapshot
          ? { label: 'Receiving staff', value: parcel.relatedStaffNameSnapshot }
          : null,
        showSecondReceiver && parcel.secondReceiverName
          ? { label: '2nd receiver', value: parcel.secondReceiverName, strong: true }
          : null,
        showSecondReceiver && parcel.secondReceiverName
          ? {
              label: 'Telephone',
              value: formatPhones(parcel.secondReceiverPhone, parcel.secondReceiverPhone2),
            }
          : null,
        showSender ? { label: 'Sender', value: parcel.senderName, strong: true } : null,
        showSender
          ? { label: 'Telephone', value: formatPhones(parcel.senderPhone, parcel.senderPhone2) }
          : null,
      ]}
      footer={footer}
    />
  );
});
