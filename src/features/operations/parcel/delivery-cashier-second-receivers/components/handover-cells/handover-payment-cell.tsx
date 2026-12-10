import { StackedCell } from '@/shared/datatable';
import type { ParcelSearchRow } from '../../../api/parcel.api';
import { ParcelSuperSearchPaymentCell } from '../../../components/parcel-super-search';
import { formatHandoverMoney } from '../../utils';

/** Payment group: parcel payment state, then the configured and remaining delivery fee. */
export function HandoverPaymentCell({ parcel }: { parcel: ParcelSearchRow }) {
  return (
    <div className="space-y-1">
      <ParcelSuperSearchPaymentCell parcel={parcel} />
      <StackedCell
        lines={[
          { label: 'Delivery fee', value: formatHandoverMoney(parcel.deliveryFeePsw) },
          {
            label: 'Fee to collect',
            value: formatHandoverMoney(parcel.outstandingDeliveryFeePsw ?? parcel.deliveryFeePsw),
          },
        ]}
      />
    </div>
  );
}
