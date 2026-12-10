import { useMemo } from 'react';
import { useParams } from 'react-router-dom';
import {
  useGetFleetVehicleQuery,
  useListFleetVehicleDocumentsQuery,
  type FleetVehicleDocument,
} from '../api/fleet-transport.api';

const NONE: FleetVehicleDocument[] = [];
const expiryTime = (value: string | null) =>
  value ? new Date(value).getTime() : Number.MAX_SAFE_INTEGER;

/** Vehicle and its documents, documents ordered by expiry (no expiry last) as before. */
export function useFleetVehicleDetail() {
  const { id: vehicleId = '' } = useParams<{ id: string }>();
  const vehicle = useGetFleetVehicleQuery(vehicleId, { skip: !vehicleId });
  const documents = useListFleetVehicleDocumentsQuery({ vehicleId }, { skip: !vehicleId });
  const documentRows = documents.data ?? NONE;
  const timeline = useMemo(
    () => documentRows.toSorted((a, b) => expiryTime(a.expiresAt) - expiryTime(b.expiresAt)),
    [documentRows],
  );
  return { vehicleId, vehicle, documents, timeline };
}
