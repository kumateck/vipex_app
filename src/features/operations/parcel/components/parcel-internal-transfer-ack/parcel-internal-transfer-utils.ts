import { ParcelHolderType } from '@/db/schemas/enums';
import type { ParcelInternalTransferRow } from '../../api/parcel.api';

export function holderTypeLabel(value: number) {
  switch (value) {
    case ParcelHolderType.BRANCH:
      return 'Main Branch';
    case ParcelHolderType.LOCATION:
      return 'Location';
    case ParcelHolderType.WAREHOUSE:
      return 'Warehouse';
    default:
      return `Holder ${value}`;
  }
}

type TransferHolders = Pick<
  ParcelInternalTransferRow,
  | 'sourceHolderType'
  | 'sourceLocationName'
  | 'sourceWarehouseName'
  | 'destinationHolderType'
  | 'destinationLocationName'
  | 'destinationWarehouseName'
>;

export const transferFrom = (row: TransferHolders) =>
  row.sourceLocationName ?? row.sourceWarehouseName ?? holderTypeLabel(row.sourceHolderType);

export const transferTo = (row: TransferHolders) =>
  row.destinationLocationName ??
  row.destinationWarehouseName ??
  holderTypeLabel(row.destinationHolderType);

/** Text the pending-transfer search matches against (the values shown in the table). */
export const transferSearchText = (row: ParcelInternalTransferRow) =>
  [
    row.referenceNo,
    transferFrom(row),
    transferTo(row),
    row.itemCount,
    row.transferredByName,
    row.transferredAt,
  ].join(' ');
