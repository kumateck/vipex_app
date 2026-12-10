import {
  InventoryApprovalEntityType,
  InventoryApprovalStatus,
  InventoryEventType,
  InventoryReplenishmentProposalStatus,
  StockLotStatus,
} from '@/db/schemas/enums';
import type { StatusTone } from '@/shared/layout';

type StatusMap = Record<number, { label: string; tone: StatusTone }>;

/** Label and tone for a status; unknown values show the raw number, as the pages did before. */
export function statusOf(map: StatusMap, value: number) {
  return map[value] ?? { label: String(value), tone: 'neutral' as const };
}

export function labelOf(map: Record<number, string>, value: number): string {
  return map[value] ?? String(value);
}

export const APPROVAL_STATUS: StatusMap = {
  [InventoryApprovalStatus.PENDING]: { label: 'Pending', tone: 'warning' },
  [InventoryApprovalStatus.APPROVED]: { label: 'Approved', tone: 'success' },
  [InventoryApprovalStatus.REJECTED]: { label: 'Rejected', tone: 'danger' },
  [InventoryApprovalStatus.ESCALATED]: { label: 'Escalated', tone: 'accent' },
  [InventoryApprovalStatus.CANCELLED]: { label: 'Cancelled', tone: 'neutral' },
};

export const APPROVAL_ENTITY: Record<number, string> = {
  [InventoryApprovalEntityType.STOCK_REQUEST]: 'Stock request',
  [InventoryApprovalEntityType.STOCK_TRANSFER]: 'Stock transfer',
  [InventoryApprovalEntityType.STOCK_ADJUSTMENT]: 'Stock adjustment',
  [InventoryApprovalEntityType.REPLENISHMENT_PROPOSAL]: 'Replenishment proposal',
};

export const REPLENISHMENT_STATUS: StatusMap = {
  [InventoryReplenishmentProposalStatus.DRAFT]: { label: 'Draft', tone: 'neutral' },
  [InventoryReplenishmentProposalStatus.SUBMITTED]: { label: 'Submitted', tone: 'info' },
  [InventoryReplenishmentProposalStatus.APPROVED]: { label: 'Approved', tone: 'success' },
  [InventoryReplenishmentProposalStatus.REJECTED]: { label: 'Rejected', tone: 'danger' },
  [InventoryReplenishmentProposalStatus.CANCELLED]: { label: 'Cancelled', tone: 'neutral' },
};

export const STOCK_LOT_STATUS: StatusMap = {
  [StockLotStatus.ACTIVE]: { label: 'Active', tone: 'success' },
  [StockLotStatus.EXPIRED]: { label: 'Expired', tone: 'danger' },
  [StockLotStatus.QUARANTINED]: { label: 'Quarantined', tone: 'warning' },
  [StockLotStatus.DEPLETED]: { label: 'Depleted', tone: 'neutral' },
};

export const INVENTORY_EVENT: Record<number, string> = {
  [InventoryEventType.POLICY_UPDATED]: 'Policy updated',
  [InventoryEventType.APPROVAL_SUBMITTED]: 'Approval submitted',
  [InventoryEventType.APPROVAL_DECIDED]: 'Approval decided',
  [InventoryEventType.VALUATION_RECOMPUTED]: 'Valuation recomputed',
  [InventoryEventType.REPLENISHMENT_GENERATED]: 'Replenishment generated',
  [InventoryEventType.REPLENISHMENT_DECIDED]: 'Replenishment decided',
  [InventoryEventType.TASK_CREATED]: 'Task created',
  [InventoryEventType.TASK_SCANNED]: 'Task scanned',
  [InventoryEventType.CORRECTION_POSTED]: 'Correction posted',
};

/** Same as `statusOf`, but unknown values read "Unknown", as the count-session and reservation lists did. */
export function statusOrUnknown(map: StatusMap, value: number) {
  return map[value] ?? { label: 'Unknown', tone: 'neutral' as const };
}

export const STOCK_COUNT_SESSION_STATUS: StatusMap = {
  0: { label: 'Draft', tone: 'neutral' },
  1: { label: 'Submitted', tone: 'info' },
  2: { label: 'Approved', tone: 'success' },
  3: { label: 'Cancelled', tone: 'neutral' },
};

export const RESERVATION_STATUS: StatusMap = {
  0: { label: 'Open', tone: 'info' },
  1: { label: 'Partially Allocated', tone: 'warning' },
  2: { label: 'Allocated', tone: 'success' },
  3: { label: 'Issued', tone: 'success' },
  4: { label: 'Short', tone: 'danger' },
  5: { label: 'Cancelled', tone: 'neutral' },
};

/** Allocate and Issue are not offered for issued (3) or cancelled (5) reservations (unchanged rule). */
export function reservationIsClosed(status: number) {
  return status === 3 || status === 5;
}

/** Location type codes as the stock pages label them. */
export function locationTypeLabel(type: number) {
  if (type === 0) return 'Main Store';
  if (type === 1) return 'Branch Store';
  if (type === 2) return 'Consumption Location';
  return 'Unknown';
}

/** Which reorder rule produced a suggestion's thresholds. */
export function thresholdSourceLabel(
  source: 'product_default' | 'branch_location_type' | 'location_override',
) {
  if (source === 'location_override') return 'Location override';
  if (source === 'branch_location_type') return 'Branch + type';
  return 'Product default';
}

/** Allocation strategy codes on the stock allocation policy. */
export function allocationStrategyLabel(strategy: number) {
  if (strategy === 0) return 'FEFO';
  if (strategy === 1) return 'Oldest Receipt';
  if (strategy === 2) return 'Highest Available';
  return 'Unknown';
}
