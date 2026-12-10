import type { StatusTone } from '@/shared/layout';

type StatusMap = Record<number, { label: string; tone: StatusTone }>;

/** Same labels the list pages used before; unknown values show "Unknown", as before. */
export function statusOf(map: StatusMap, value: number) {
  return map[value] ?? { label: 'Unknown', tone: 'neutral' as const };
}

export const PURCHASE_ORDER_STATUS: StatusMap = {
  0: { label: 'Open', tone: 'info' },
  1: { label: 'Partially received', tone: 'warning' },
  2: { label: 'Received', tone: 'success' },
  3: { label: 'Cancelled', tone: 'neutral' },
};

export const SUPPLIER_QUOTE_STATUS: StatusMap = {
  0: { label: 'Draft', tone: 'neutral' },
  1: { label: 'Submitted', tone: 'info' },
  2: { label: 'Accepted', tone: 'success' },
  3: { label: 'Rejected', tone: 'danger' },
};

/** Only submitted quotes can be accepted (unchanged rule from the list page). */
export const QUOTE_ACCEPTABLE_STATUS = 1;

export const DEMAND_STATUS: StatusMap = {
  0: { label: 'Open', tone: 'warning' },
  1: { label: 'Consolidated', tone: 'info' },
  2: { label: 'Converted', tone: 'success' },
  3: { label: 'Cancelled', tone: 'neutral' },
  4: { label: 'Approved', tone: 'success' },
};

/** Demands that wait for an approval decision (the statuses the approvals page showed). */
export const DEMAND_APPROVAL_STATUSES = [0, 1] as const;

export const DEMAND_URGENCY: StatusMap = {
  0: { label: 'Low', tone: 'neutral' },
  1: { label: 'Normal', tone: 'info' },
  2: { label: 'High', tone: 'warning' },
  3: { label: 'Critical', tone: 'danger' },
};

/** Status labels for the demands list (2 is "Converted to PR" there, as before). */
export const DEMAND_LIST_STATUS: StatusMap = {
  ...DEMAND_STATUS,
  2: { label: 'Converted to PR', tone: 'success' },
};

/** Only open demands can be converted to purchase requests (unchanged rule). */
export const DEMAND_CONVERTIBLE_STATUS = 0;

export const DEMAND_SOURCE_MODULES = [
  { value: 'fleet_transport', label: 'Fleet Transport' },
  { value: 'inventory', label: 'Inventory' },
  { value: 'operations', label: 'Operations' },
  { value: 'general', label: 'General' },
] as const;

/** Purchase request statuses; anything else shows "Draft", as the list did before. */
export const PURCHASE_REQUEST_STATUS: StatusMap = {
  1: { label: 'Submitted', tone: 'info' },
  2: { label: 'Approved', tone: 'success' },
  3: { label: 'Rejected', tone: 'danger' },
};

export function purchaseRequestStatus(status: number) {
  return PURCHASE_REQUEST_STATUS[status] ?? { label: 'Draft', tone: 'neutral' as const };
}
