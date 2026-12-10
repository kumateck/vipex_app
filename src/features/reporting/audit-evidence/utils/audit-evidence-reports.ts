import { PermissionKeys } from '@/shared/permissions/constants';
import type { AuditEvidenceReportDef, AuditEvidenceReportKey } from '../types/audit-evidence.types';

const exceptions = { name: 'exceptionsOnly', label: 'Exceptions only' } as const;
const open = { name: 'openOnly', label: 'Open only' } as const;

/** The external audit evidence APIs (docs/AUDIT_EVIDENCE.md), in menu order. */
export const AUDIT_EVIDENCE_REPORTS: readonly AuditEvidenceReportDef[] = [
  {
    key: 'trial-balance',
    label: 'Trial balance',
    group: 'Financial evidence',
    path: '/evidence/trial-balance',
    permission: PermissionKeys.CanViewAuditLedgerEvidence,
    description: 'Opening, period debit and credit activity and closing balance per account.',
    paged: false,
  },
  {
    key: 'journal-lines',
    label: 'Journal lines',
    group: 'Financial evidence',
    path: '/evidence/journal-lines',
    permission: PermissionKeys.CanViewAuditLedgerEvidence,
    description: 'Posted journal lines with their source references and approvals.',
    paged: true,
  },
  {
    key: 'cash-confirmations',
    label: 'Cash confirmations',
    group: 'Financial evidence',
    path: '/evidence/cash-confirmations',
    permission: PermissionKeys.CanViewAuditCashEvidence,
    description: 'Expected and counted cash and mobile money with shortages and overages.',
    flag: exceptions,
    paged: true,
  },
  {
    key: 'bank-settlements',
    label: 'Bank settlements',
    group: 'Financial evidence',
    path: '/evidence/bank-settlements',
    permission: PermissionKeys.CanViewAuditBankEvidence,
    description: 'Expected and banked amounts, variances and approvals.',
    flag: exceptions,
    paged: true,
  },
  {
    key: 'parcel-payments',
    label: 'Parcel payments',
    group: 'Financial evidence',
    path: '/evidence/parcel-payments',
    permission: PermissionKeys.CanViewAuditPaymentEvidence,
    description: 'Parcel receipts, credit and voids with stored amounts.',
    paged: true,
  },
  {
    key: 'parcel-lifecycle',
    label: 'Parcel lifecycle',
    group: 'Parcel operations',
    path: '/operations/parcel-lifecycle',
    permission: PermissionKeys.CanViewAuditParcelOperations,
    description: 'Booking, receiving, delivery and current custody for each parcel.',
    flag: exceptions,
    paged: true,
  },
  {
    key: 'consignment-receiving',
    label: 'Consignment receiving',
    group: 'Parcel operations',
    path: '/operations/consignment-receiving',
    permission: PermissionKeys.CanViewAuditParcelOperations,
    description: 'Manifest items, recorded arrivals and closures with exceptions.',
    flag: exceptions,
    paged: true,
  },
  {
    key: 'internal-transfers',
    label: 'Internal transfers',
    group: 'Parcel operations',
    path: '/operations/internal-transfers',
    permission: PermissionKeys.CanViewAuditParcelOperations,
    description: 'Custody transfers between holders and their acknowledgement.',
    flag: { name: 'pendingOnly', label: 'Pending only' },
    paged: true,
  },
  {
    key: 'discrepancies',
    label: 'Parcel discrepancies',
    group: 'Parcel operations',
    path: '/operations/discrepancies',
    permission: PermissionKeys.CanViewAuditParcelExceptions,
    description: 'Reported discrepancies, classification and resolution.',
    flag: open,
    paged: true,
  },
  {
    key: 'reconciliation-cases',
    label: 'Parcel reconciliation cases',
    group: 'Parcel operations',
    path: '/operations/reconciliation-cases',
    permission: PermissionKeys.CanViewAuditParcelExceptions,
    description: 'Charge corrections from request to approval and execution.',
    flag: open,
    paged: true,
  },
];

export function auditEvidenceReport(key: AuditEvidenceReportKey) {
  return AUDIT_EVIDENCE_REPORTS.find((report) => report.key === key)!;
}

/** Reports this user may open. */
export function allowedAuditEvidenceReports(permissions: readonly string[]) {
  const granted = new Set(permissions);
  return AUDIT_EVIDENCE_REPORTS.filter((report) => granted.has(report.permission));
}
