import {
  InventoryLocationType,
  StockAdjustmentReason,
  StockMovementType,
  TransferStatus,
  UnitOfMeasure,
} from '@/db/schemas/enums';
import { formatDateTime } from '../utils/report-format';
import type { CatalogColumn } from './catalog-table';
import { label, num, section, text } from './catalog-table';

export const UNIT_LABELS: Record<number, string> = {
  [UnitOfMeasure.PIECE]: 'Piece',
  [UnitOfMeasure.BOX]: 'Box',
  [UnitOfMeasure.CARTON]: 'Carton',
  [UnitOfMeasure.KG]: 'Kg',
  [UnitOfMeasure.LITER]: 'Litre',
  [UnitOfMeasure.METER]: 'Metre',
  [UnitOfMeasure.PACK]: 'Pack',
  [UnitOfMeasure.DOZEN]: 'Dozen',
};
export const LOCATION_TYPE_LABELS: Record<number, string> = {
  [InventoryLocationType.MAIN_STORE]: 'Main store',
  [InventoryLocationType.BRANCH_STORE]: 'Branch store',
  [InventoryLocationType.CONSUMPTION_LOCATION]: 'Consumption',
};
export const MOVEMENT_LABELS: Record<number, string> = {
  [StockMovementType.RECEIPT]: 'Receipt',
  [StockMovementType.ISSUE]: 'Issue',
  [StockMovementType.ADJUSTMENT]: 'Adjustment',
  [StockMovementType.TRANSFER_OUT]: 'Transfer out',
  [StockMovementType.TRANSFER_IN]: 'Transfer in',
};
export const REASON_LABELS: Record<number, string> = {
  [StockAdjustmentReason.DAMAGE]: 'Damage',
  [StockAdjustmentReason.LOSS]: 'Loss',
  [StockAdjustmentReason.FOUND]: 'Found',
  [StockAdjustmentReason.RECOUNT]: 'Recount',
  [StockAdjustmentReason.EXPIRED]: 'Expired',
  [StockAdjustmentReason.OTHER]: 'Other',
};
export const TRANSFER_LABELS: Record<number, string> = {
  [TransferStatus.PENDING]: 'Pending',
  [TransferStatus.IN_TRANSIT]: 'In transit',
  [TransferStatus.COMPLETED]: 'Completed',
  [TransferStatus.CANCELLED]: 'Cancelled',
  [TransferStatus.PARTIALLY_FULFILLED]: 'Partially fulfilled',
};

/** Product fields every inventory row carries (server: `areas/inventory.ts`). */
export interface ProductFields {
  sku: string;
  productName: string;
  categoryName: string | null;
  unit: number;
  minStockLevel: number;
}
export interface StockRow extends ProductFields {
  locationName: string;
  locationType: number;
  branchName: string | null;
  quantity: number;
  updatedAt: string | null;
}
export interface ProductRow extends ProductFields {
  isRecoverable: boolean;
  onHand: number;
  locations: number;
}
export interface ActivityRow extends ProductFields {
  createdAt: string | null;
  movementType?: number;
  reason?: number;
  status?: number;
  locationName?: string | null;
  branchName?: string | null;
  quantity?: number;
  quantityChange?: number;
  fulfilledQuantity?: number;
  referenceType?: string | null;
  fromName?: string | null;
  fromBranch?: string | null;
  toName?: string | null;
  toBranch?: string | null;
  completedAt?: string | null;
  notes: string | null;
  createdByName: string | null;
}

export const at = (value: string | null | undefined) => formatDateTime(value ?? null);
export const qty = (value: unknown) => num(value).toLocaleString();
export const product = <T extends ProductFields>(): CatalogColumn<T>[] => [
  ['Product', (r) => r.productName],
  ['SKU', (r) => r.sku],
  ['Category', (r) => text(r.categoryName)],
  ['Unit', (r) => label(UNIT_LABELS, r.unit)],
];
export const PRODUCT_GROUP = { header: 'Product', fields: ['Product', 'SKU', 'Category'] };
export const BRANCH = { kind: 'branch' } as const;
export const DATES = [BRANCH, { kind: 'dateRange' }] as const;
export const stockLocation: CatalogColumn<StockRow>[] = [
  ['Location', (r) => r.locationName],
  ['Branch', (r) => text(r.branchName)],
];

export function stockList(
  heading: string,
  rows: StockRow[],
  extra: CatalogColumn<StockRow>[] = [],
) {
  return section(
    heading,
    rows,
    [
      ...product<StockRow>(),
      ...stockLocation,
      ['On Hand', (r) => qty(r.quantity)],
      ['Minimum', (r) => qty(r.minStockLevel)],
      ...extra,
    ],
    [PRODUCT_GROUP, { header: 'Location', fields: ['Location', 'Branch'] }],
  );
}

export function activity(
  heading: string,
  rows: ActivityRow[],
  first: CatalogColumn<ActivityRow>[],
  rest: CatalogColumn<ActivityRow>[],
) {
  return section(
    heading,
    rows,
    [
      ['Date', (r) => at(r.createdAt)],
      ...first,
      ...product<ActivityRow>(),
      ...rest,
      ['By', (r) => text(r.createdByName)],
      ['Notes', (r) => text(r.notes)],
    ],
    [PRODUCT_GROUP],
  );
}
