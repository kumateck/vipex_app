import type { ParcelSearchRow } from '../../api/parcel.api';
import { ParcelCustomerCell } from '../parcel-party-route-cells';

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

/** Super Search customer column: the shared labelled Customer cell (receiver first, then sender). */
export function ParcelSuperSearchCustomersCell({ parcel }: { parcel: CustomerFields }) {
  return <ParcelCustomerCell parcel={parcel} />;
}
