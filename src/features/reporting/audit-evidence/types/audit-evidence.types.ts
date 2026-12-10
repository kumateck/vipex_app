import type { PermissionKey } from '@/shared/permissions/constants';

export type AuditEvidenceReportKey =
  | 'trial-balance'
  | 'journal-lines'
  | 'cash-confirmations'
  | 'bank-settlements'
  | 'parcel-payments'
  | 'parcel-lifecycle'
  | 'consignment-receiving'
  | 'internal-transfers'
  | 'discrepancies'
  | 'reconciliation-cases';

/** The optional "only the rows that need attention" filter each report supports. */
export type AuditEvidenceFlag = 'exceptionsOnly' | 'openOnly' | 'pendingOnly';

export interface AuditEvidenceReportDef {
  key: AuditEvidenceReportKey;
  label: string;
  group: 'Financial evidence' | 'Parcel operations';
  /** API path under /reports/audit. */
  path: string;
  permission: PermissionKey;
  description: string;
  flag?: { name: AuditEvidenceFlag; label: string };
  /** The trial balance returns every account in one response; the others are paged registers. */
  paged: boolean;
}

export type AuditEvidenceCell = string | number | boolean | null;
export type AuditEvidenceRow = Record<string, AuditEvidenceCell>;

export interface AuditEvidenceResponse {
  period: { from: string; to: string; branchId?: string | null };
  generatedAt: string;
  currency?: string;
  data: AuditEvidenceRow[];
  totals?: Record<string, AuditEvidenceCell>;
  meta?: { page: number; pageSize: number; totalRecords: number; totalPages?: number };
}

export interface AuditEvidenceQuery {
  report: AuditEvidenceReportKey;
  from: string;
  to: string;
  branchId?: string;
  flag?: boolean;
  page?: number;
  pageSize?: number;
}
