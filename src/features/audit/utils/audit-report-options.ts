import type { EntityAuditLog } from '../api';

export const ALL_AUDIT = '__all__';

const MODULES = [
  ['Accounting', 'accounting'],
  ['Audit', 'audit'],
  ['Branch', 'branch'],
  ['Cashier', 'cashier'],
  ['Customer', 'customer'],
  ['Employee', 'employee'],
  ['Fleet', 'fleet'],
  ['Leave', 'leave'],
  ['Notification', 'notification'],
  ['Parcel', 'parcel'],
  ['Payroll', 'payroll'],
  ['Procurement', 'procurement'],
  ['Reconciliation', 'reconciliation'],
  ['Role', 'role'],
  ['Upload', 'upload'],
  ['Warehouse', 'warehouse'],
] as const;

/** Module filter options of the by-module report. */
export const AUDIT_MODULE_OPTIONS = MODULES.map(([label, value]) => ({ label, value }));
/** The by-entity report never listed the Audit module. */
export const AUDIT_ENTITY_MODULE_OPTIONS = AUDIT_MODULE_OPTIONS.filter(
  (option) => option.value !== 'audit',
);

export const AUDIT_RISK_OPTIONS = [
  { value: 'override', label: 'Override activity' },
  { value: 'reject', label: 'Rejected actions' },
  { value: 'failed', label: 'Failed attempts' },
  { value: 'delete', label: 'Delete operations' },
  { value: 'suspicious', label: 'Explicit suspicious flags' },
];

export function mapRiskFlag(row: EntityAuditLog) {
  const searchable = `${row.action} ${row.message ?? ''}`.toLowerCase();
  if (searchable.includes('override')) return 'Override';
  if (searchable.includes('reject')) return 'Rejected';
  if (searchable.includes('failed')) return 'Failed';
  if (searchable.includes('delete')) return 'Delete';
  if (searchable.includes('suspicious')) return 'Suspicious';
  return 'General';
}

export function readPermissionCount(metadata: unknown) {
  if (!metadata || typeof metadata !== 'object') return 0;
  const value = (metadata as Record<string, unknown>).permissionCount;
  return typeof value === 'number' ? value : 0;
}
