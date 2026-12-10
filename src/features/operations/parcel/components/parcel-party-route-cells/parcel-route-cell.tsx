import { memo } from 'react';
import { TwoLineCell } from '@/shared/datatable';
import { pickupOfficeLabel } from '@/shared/shipments/receiving-office';

export interface ParcelRouteFields {
  sourceName?: string | null;
  sourceLocationName?: string | null;
  destinationName?: string | null;
  pickupLocationName?: string | null;
  receivingOfficeName?: string | null;
}

const dash = (value: string | null | undefined) => value || '-';

/**
 * Route: "Source → Destination" branches on top, "source location → pickup location" muted below.
 * Screen readers hear "From … to …".
 */
export const ParcelRouteCell = memo(function ParcelRouteCell({
  parcel,
}: {
  parcel: ParcelRouteFields;
}) {
  const pickup = pickupOfficeLabel(parcel.pickupLocationName, parcel.receivingOfficeName);
  const hasLocations = Boolean(parcel.sourceLocationName || pickup);
  return (
    <TwoLineCell
      primary={
        <>
          <span className="sr-only">From </span>
          {dash(parcel.sourceName)}
          <span aria-hidden="true"> → </span>
          <span className="sr-only"> to </span>
          {dash(parcel.destinationName)}
        </>
      }
      secondary={
        hasLocations ? (
          <>
            <span className="sr-only">Locations: </span>
            {dash(parcel.sourceLocationName)}
            <span aria-hidden="true"> → </span>
            <span className="sr-only"> to </span>
            {dash(pickup)}
          </>
        ) : null
      }
    />
  );
});
