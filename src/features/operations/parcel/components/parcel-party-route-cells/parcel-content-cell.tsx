import { memo } from 'react';
import { TwoLineCell } from '@/shared/datatable';

export interface ParcelContentFields {
  parcelDetails?: string | null;
  parcelContent?: string | null;
}

/** Parcel: what was booked (details) on top, what is inside (content) muted below. */
export const ParcelContentCell = memo(function ParcelContentCell({
  parcel,
}: {
  parcel: ParcelContentFields;
}) {
  return (
    <TwoLineCell
      srLabel="Details"
      primary={parcel.parcelDetails}
      secondary={
        parcel.parcelContent ? (
          <>
            <span className="sr-only">Content: </span>
            {parcel.parcelContent}
          </>
        ) : null
      }
    />
  );
});
