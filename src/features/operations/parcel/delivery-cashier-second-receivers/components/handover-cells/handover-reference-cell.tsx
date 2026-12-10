import { StackedCell } from '@/shared/datatable';
import type { ParcelSearchRow } from '../../../api/parcel.api';
import { ParcelStorageFeeBadge } from '../../../components/parcel-storage-fee-badge';

/** Reference group: booking, tracking and consignment codes, with the storage fee badge. */
export function HandoverReferenceCell({ parcel }: { parcel: ParcelSearchRow }) {
  return (
    <StackedCell
      lines={[
        { label: 'Booking', value: parcel.bookingCode, strong: true },
        { label: 'Tracking', value: parcel.trackingCode },
        { label: 'Consignment', value: parcel.consignmentCode },
      ]}
      footer={<ParcelStorageFeeBadge storageChargePsw={parcel.storageChargePsw} />}
    />
  );
}
