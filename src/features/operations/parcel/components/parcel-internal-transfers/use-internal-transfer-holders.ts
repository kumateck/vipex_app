import { useMemo, useState } from 'react';
import { ParcelHolderType } from '@/db/schemas/enums';

/** Source and destination holder fields of the create-transfer form, and their request shape. */
export function useInternalTransferHolders(defaultLocationId: string) {
  const [sourceHolderType, setSourceHolderType] = useState(
    defaultLocationId ? String(ParcelHolderType.LOCATION) : String(ParcelHolderType.BRANCH),
  );
  const [sourceLocationId, setSourceLocationId] = useState(defaultLocationId);
  const [sourceWarehouseId, setSourceWarehouseId] = useState('');
  const [destinationHolderType, setDestinationHolderType] = useState(
    String(ParcelHolderType.LOCATION),
  );
  const [destinationLocationId, setDestinationLocationId] = useState('');
  const [destinationWarehouseId, setDestinationWarehouseId] = useState('');

  return useMemo(() => {
    const source = Number(sourceHolderType);
    const destination = Number(destinationHolderType);
    return {
      sourceHolderType,
      setSourceHolderType,
      sourceLocationId,
      setSourceLocationId,
      sourceWarehouseId,
      setSourceWarehouseId,
      destinationHolderType,
      setDestinationHolderType,
      destinationLocationId,
      setDestinationLocationId,
      destinationWarehouseId,
      setDestinationWarehouseId,
      toRequest: () => ({
        sourceHolderType: source,
        sourceLocationId: source === ParcelHolderType.LOCATION ? sourceLocationId || null : null,
        sourceWarehouseId: source === ParcelHolderType.WAREHOUSE ? sourceWarehouseId || null : null,
        destinationHolderType: destination,
        destinationLocationId:
          destination === ParcelHolderType.LOCATION ? destinationLocationId || null : null,
        destinationWarehouseId:
          destination === ParcelHolderType.WAREHOUSE ? destinationWarehouseId || null : null,
      }),
    };
  }, [
    destinationHolderType,
    destinationLocationId,
    destinationWarehouseId,
    sourceHolderType,
    sourceLocationId,
    sourceWarehouseId,
  ]);
}
