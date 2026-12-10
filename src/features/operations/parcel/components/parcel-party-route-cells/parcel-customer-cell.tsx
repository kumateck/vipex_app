import { memo } from 'react';
import { TwoLineCell } from '@/shared/datatable';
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

const joined = (...parts: Array<string | null | undefined>) =>
  parts.filter(Boolean).join(' · ') || '-';

/**
 * Customer: receiver on top, then muted lines for the receiver's telephone, receiving staff,
 * second receiver and "From" sender with telephone. Screen readers hear the role of each person.
 */
export const ParcelCustomerCell = memo(function ParcelCustomerCell({
  parcel,
  showSender = true,
  showSecondReceiver = false,
  showHomeDelivery = false,
  showStorageFee = false,
}: ParcelCustomerCellProps) {
  const homeDelivery = showHomeDelivery && parcel.homeDeliveryRequested;
  const secondReceiver = showSecondReceiver && parcel.secondReceiverName;
  return (
    <div className="min-w-36 space-y-1">
      <TwoLineCell
        srLabel="Receiver"
        primary={parcel.receiverName}
        adornment={<CallSenderBadge callSender={parcel.callSender} />}
        secondary={[
          <>
            <span className="sr-only">Receiver telephone: </span>
            {formatPhones(parcel.receiverPhone, parcel.receiverPhone2) || '-'}
          </>,
          parcel.relatedStaffNameSnapshot ? (
            <>Receiving staff: {parcel.relatedStaffNameSnapshot}</>
          ) : null,
          secondReceiver ? (
            <>
              2nd receiver:{' '}
              {joined(
                parcel.secondReceiverName,
                formatPhones(parcel.secondReceiverPhone, parcel.secondReceiverPhone2),
              )}
            </>
          ) : null,
          showSender ? (
            <>
              From{' '}
              <span className="text-foreground/80">
                {joined(parcel.senderName, formatPhones(parcel.senderPhone, parcel.senderPhone2))}
              </span>
            </>
          ) : null,
        ]}
      />
      {homeDelivery ? <p className="text-sm font-medium">Home delivery</p> : null}
      {showStorageFee ? <ParcelStorageFeeBadge storageChargePsw={parcel.storageChargePsw} /> : null}
    </div>
  );
});
