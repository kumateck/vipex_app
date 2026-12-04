import type { ParcelSearchRow } from '../../api/parcel.api';
import { CallSenderBadge } from '../call-sender-badge';

type CustomerFields = Pick<
  ParcelSearchRow,
  | 'senderName'
  | 'senderPhone'
  | 'senderPhone2'
  | 'receiverName'
  | 'receiverPhone'
  | 'receiverPhone2'
  | 'relatedStaffNameSnapshot'
  | 'callSender'
>;

export function ParcelSuperSearchCustomersCell({ parcel }: { parcel: CustomerFields }) {
  return (
    <div className="space-y-1 text-xs">
      <p>
        <span className="text-muted-foreground">Sender:</span> {parcel.senderName ?? '-'}
      </p>
      <p>
        <span className="text-muted-foreground">Tel:</span>{' '}
        {[parcel.senderPhone, parcel.senderPhone2].filter(Boolean).join(' / ') || '-'}
      </p>
      <div className="flex flex-wrap items-center gap-1.5">
        <p>
          <span className="text-muted-foreground">Receiver:</span> {parcel.receiverName ?? '-'}
        </p>
        <CallSenderBadge callSender={parcel.callSender} />
      </div>
      {parcel.relatedStaffNameSnapshot ? (
        <p>
          <span className="text-muted-foreground">Receiving staff:</span>{' '}
          {parcel.relatedStaffNameSnapshot}
        </p>
      ) : null}
      <p>
        <span className="text-muted-foreground">Tel:</span>{' '}
        {[parcel.receiverPhone, parcel.receiverPhone2].filter(Boolean).join(' / ') || '-'}
      </p>
    </div>
  );
}
