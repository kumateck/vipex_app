import { Badge } from '@/components/ui/badge';
import { StackedCell } from '@/shared/datatable';
import type { ParcelSearchRow } from '../../../api/parcel.api';

/** Delivery group: stage, assigned rider and the home delivery address. */
export function HandoverDeliveryCell({
  parcel,
  stage,
}: {
  parcel: ParcelSearchRow;
  stage: string;
}) {
  return (
    <StackedCell
      lines={[
        { label: 'Stage', value: <Badge variant="secondary">{stage}</Badge> },
        { label: 'Rider', value: parcel.riderName || 'Not assigned', strong: true },
        { label: 'Address', value: parcel.dropoffAddress },
      ]}
    />
  );
}
