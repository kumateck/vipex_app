import { useMemo } from 'react';
import type { VxColumnDef } from '@/shared/datatable';
import type { AuditEvidenceRow } from '../types/audit-evidence.types';
import {
  auditColumnKeys,
  auditColumnLabel,
  formatAuditCell,
  isAmountKey,
} from '../utils/audit-evidence-format';

/** One column per API field, labelled in words; amounts in cedis and right-aligned. */
export function useAuditEvidenceColumns(rows: readonly AuditEvidenceRow[]) {
  const keys = auditColumnKeys(rows).join('|');
  return useMemo<VxColumnDef<AuditEvidenceRow>[]>(
    () =>
      (keys ? keys.split('|') : []).map((key) => ({
        id: key,
        header: auditColumnLabel(key),
        accessorFn: (row: AuditEvidenceRow) => row[key] ?? null,
        enableSorting: false,
        meta: isAmountKey(key) ? { align: 'right' as const } : undefined,
        cell: ({ row }) => formatAuditCell(key, row.original[key] ?? null),
      })),
    [keys],
  );
}
