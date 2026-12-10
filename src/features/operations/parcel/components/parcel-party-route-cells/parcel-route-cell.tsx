import { memo } from 'react';
import { StackedCell } from '@/shared/datatable';
import { pickupOfficeLabel } from '@/shared/shipments/receiving-office';

export interface ParcelRouteFields {
  sourceName?: string | null;
  sourceLocationName?: string | null;
  destinationName?: string | null;
  pickupLocationName?: string | null;
  receivingOfficeName?: string | null;
}

/** Route group: source branch and location, then destination branch and pickup location. */
export const ParcelRouteCell = memo(function ParcelRouteCell({
  parcel,
}: {
  parcel: ParcelRouteFields;
}) {
  return (
    <StackedCell
      lines={[
        { label: 'Source', value: parcel.sourceName, strong: true },
        { label: 'Location', value: parcel.sourceLocationName },
        { label: 'Destination', value: parcel.destinationName, strong: true },
        {
          label: 'Location',
          value: pickupOfficeLabel(parcel.pickupLocationName, parcel.receivingOfficeName),
        },
      ]}
    />
  );
});
