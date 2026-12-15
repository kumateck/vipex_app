import { useMemo } from 'react';
import { TwoLineCell, type VxColumnDef } from '@/shared/datatable';
import type { AuditEvidenceReportKey, AuditEvidenceRow } from '../types/audit-evidence.types';
import { auditCellLines } from '../utils/audit-evidence-format';
import { auditGroups } from '../utils/audit-evidence-groups';

export function useAuditEvidenceColumns(report?: AuditEvidenceReportKey) {
  return useMemo<VxColumnDef<AuditEvidenceRow>[]>(() => {
    if (!report) return [];
    return auditGroups[report].map((group) => ({
      id: group.header,
      header: group.header,
      size: group.header === 'Parcel' ? 185 : 160,
      enableSorting: false,
      meta: group.header.includes('GHS') ? { align: 'right' as const } : undefined,
      cell: ({ row }) => {
        const [primary, ...secondary] = auditCellLines(report, group, row.original);
        return <TwoLineCell primary={primary} secondary={secondary} />;
      },
    }));
  }, [report]);
}
