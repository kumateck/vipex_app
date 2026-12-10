import { memo } from 'react';
import { StackedCell } from '@/shared/datatable';

export interface ParcelContentFields {
  parcelDetails?: string | null;
  parcelContent?: string | null;
}

/** Parcel group: what was booked (details) and what is inside (content). */
export const ParcelContentCell = memo(function ParcelContentCell({
  parcel,
}: {
  parcel: ParcelContentFields;
}) {
  return (
    <StackedCell
      lines={[
        { label: 'Details', value: parcel.parcelDetails, strong: true },
        { label: 'Content', value: parcel.parcelContent },
      ]}
    />
  );
});
