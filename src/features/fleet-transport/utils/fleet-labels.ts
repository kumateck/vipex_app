import type { StatusTone } from '@/shared/layout';

/** Labels for fleet enum values, shared by the fleet list pages. Same wording as before. */
export function ownershipTypeLabel(value: number) {
  if (value === 0) return 'Company Owned';
  if (value === 1) return 'Leased';
  if (value === 2) return 'Third Party';
  return 'Unknown';
}

export function fuelTypeLabel(value: number) {
  if (value === 0) return 'Petrol';
  if (value === 1) return 'Diesel';
  if (value === 2) return 'Electric';
  if (value === 3) return 'Hybrid';
  if (value === 4) return 'Gas';
  if (value === 5) return 'Other';
  return 'Unknown';
}

export function lifecycleStatusLabel(value: number) {
  if (value === 0) return 'Active';
  if (value === 1) return 'In Maintenance';
  if (value === 2) return 'Retired';
  if (value === 3) return 'Decommissioned';
  return 'Unknown';
}

export const TRIP_STATUS: Record<number, { label: string; tone: StatusTone }> = {
  0: { label: 'Planned', tone: 'info' },
  1: { label: 'In Progress', tone: 'warning' },
  2: { label: 'Completed', tone: 'success' },
  3: { label: 'Cancelled', tone: 'neutral' },
};

/** Fuel log status. Draft (0) is never offered as a filter, as before. */
export const FUEL_LOG_STATUS: Record<number, { label: string; tone: StatusTone }> = {
  0: { label: 'Draft', tone: 'neutral' },
  1: { label: 'Submitted', tone: 'warning' },
  2: { label: 'Approved', tone: 'success' },
  3: { label: 'Rejected', tone: 'danger' },
};

export const FUEL_LOG_FILTER_OPTIONS = [
  { value: '1', label: 'Submitted' },
  { value: '2', label: 'Approved' },
  { value: '3', label: 'Rejected' },
];

export const TRIP_FILTER_OPTIONS = [
  { value: '0', label: 'Planned' },
  { value: '1', label: 'In Progress' },
  { value: '2', label: 'Completed' },
  { value: '3', label: 'Cancelled' },
];

const UNKNOWN = { label: 'Unknown', tone: 'neutral' as StatusTone };

export function statusOf(map: Record<number, { label: string; tone: StatusTone }>, value: number) {
  return map[value] ?? UNKNOWN;
}

export function workOrderStatusLabel(value: number) {
  if (value === 0) return 'Open';
  if (value === 1) return 'In Progress';
  if (value === 2) return 'Completed';
  if (value === 3) return 'Cancelled';
  return 'Unknown';
}

export function rcaLifecycleLabel(value: number) {
  if (value === 0) return 'Detected';
  if (value === 1) return 'Investigating';
  if (value === 2) return 'Action Planned';
  if (value === 3) return 'Monitoring';
  if (value === 4) return 'Closed';
  if (value === 5) return 'Escalated/Reopened';
  return `Unknown (${value})`;
}

export function rosterStatusLabel(value: number) {
  return value === 0 ? 'Planned' : value === 1 ? 'Completed' : 'Cancelled';
}

export function partMovementTypeLabel(value: number) {
  return value === 0 ? 'Stock In' : value === 1 ? 'Stock Out' : 'Adjustment';
}

/** Minutes between two timestamps, or null while open or when the dates are invalid. */
export function durationMinutes(startedAt: string, endedAt: string | null) {
  if (!endedAt) return null;
  const start = new Date(startedAt).getTime();
  const end = new Date(endedAt).getTime();
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) return null;
  return (end - start) / 60000;
}

const COMPLIANCE_TYPE: Record<number, string> = {
  0: 'License',
  1: 'Training',
  2: 'Medical',
  3: 'Background Check',
  4: 'Other',
};

/** Driver compliance record type. */
export const complianceTypeLabel = (value: number) => COMPLIANCE_TYPE[value] ?? 'Unknown';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Expiry state text: "No expiry", "Expired", "Due in N day(s)" (within 30 days) or "Valid". */
export function expiryDueText(value: string | null | undefined) {
  if (!value) return 'No expiry';
  const dueAt = new Date(value).getTime();
  if (Number.isNaN(dueAt)) return 'Invalid date';
  const diffDays = Math.ceil((dueAt - Date.now()) / DAY_MS);
  if (diffDays < 0) return 'Expired';
  if (diffDays <= 30) return `Due in ${diffDays} day(s)`;
  return 'Valid';
}
