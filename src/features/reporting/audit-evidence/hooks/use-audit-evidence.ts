import { useMemo, useState } from 'react';
import { skipToken } from '@reduxjs/toolkit/query/react';
import { endOfDay, format, startOfMonth } from 'date-fns';
import type { DateRange } from 'react-day-picker';
import { toast } from 'sonner';
import { BranchType } from '@/db/schemas/enums';
import { useListBranchOptionsQuery } from '@/features/branches/api/branches.api';
import { getErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { downloadBlob, exportFilename } from '@/shared/export';
import { useAuthStore } from '@/stores/auth-store';
import { useExportAuditEvidenceMutation, useGetAuditEvidenceQuery } from '../services';
import type { AuditEvidenceQuery, AuditEvidenceReportKey } from '../types/audit-evidence.types';
import { allowedAuditEvidenceReports, auditEvidenceReport } from '../utils/audit-evidence-reports';

const ALL = '__all__';
const day = (date: Date) => format(date, 'yyyy-MM-dd');

/** Report choice, period, branch and filter (draft until Load), paging, CSV export. */
export function useAuditEvidence() {
  const user = useAuthStore((state) => state.user);
  const reports = useMemo(
    () => allowedAuditEvidenceReports(user?.permissions ?? []),
    [user?.permissions],
  );
  const isHeadOffice = user?.branch?.type === BranchType.HEADOFFICE;
  const [report, setReport] = useState<AuditEvidenceReportKey | undefined>(reports[0]?.key);
  const [range, setRange] = useState<DateRange | undefined>(() => ({
    from: startOfMonth(new Date()),
    to: endOfDay(new Date()),
  }));
  const [branchId, setBranchId] = useState(ALL);
  const [flag, setFlag] = useState(false);
  const [applied, setApplied] = useState<AuditEvidenceQuery | null>(null);
  const viewerKey = `${user?.id}:${user?.company?.id}:${user?.branch?.id}`;
  const { data: branches = [] } = useListBranchOptionsQuery(
    user?.company?.id ? { companyId: user.company.id } : undefined,
    { skip: !user?.company?.id || !isHeadOffice },
  );
  const result = useGetAuditEvidenceQuery(applied ? { ...applied, viewerKey } : skipToken);
  const [exportCsv, exportState] = useExportAuditEvidenceMutation();
  const definition = report ? auditEvidenceReport(report) : undefined;

  const load = () => {
    if (!report || !range?.from) {
      toast.error('Choose a report and a date or date range');
      return false;
    }
    const def = auditEvidenceReport(report);
    setApplied({
      report,
      from: day(range.from),
      to: day(range.to ?? range.from),
      branchId: isHeadOffice && branchId !== ALL ? branchId : undefined,
      flag: def.flag ? flag : undefined,
      ...(def.paged ? { page: 1, pageSize: 50 } : {}),
    });
    return true;
  };

  const setPage = (page: number, pageSize?: number) =>
    setApplied((current) =>
      current ? { ...current, page, pageSize: pageSize ?? current.pageSize } : current,
    );

  const downloadCsv = async () => {
    if (!applied) return;
    try {
      const blob = await exportCsv({ ...applied, viewerKey }).unwrap();
      const name = auditEvidenceReport(applied.report).label;
      // The server's CSV has no byte order mark; add one so Excel reads names and symbols.
      downloadBlob(
        exportFilename(`audit-${name}`, { from: applied.from, to: applied.to }),
        new Blob(['﻿', blob], { type: 'text/csv;charset=utf-8' }),
      );
    } catch (error) {
      toast.error(getErrorMessage(error, 'The CSV could not be exported.'));
    }
  };

  return {
    reports,
    report,
    definition,
    setReport: (next: AuditEvidenceReportKey) => {
      setReport(next);
      setFlag(false);
    },
    range,
    setRange,
    isHeadOffice,
    branches,
    branchId,
    setBranchId,
    flag,
    setFlag,
    applied,
    appliedDefinition: applied ? auditEvidenceReport(applied.report) : undefined,
    load,
    setPage,
    result,
    downloadCsv,
    exporting: exportState.isLoading,
    appliedBranchName: applied?.branchId
      ? (branches.find((branch) => branch.id === applied.branchId)?.name ?? 'Selected branch')
      : isHeadOffice
        ? 'All branches'
        : (user?.branch?.name ?? 'My branch'),
    generatedBy: user?.fullname ?? null,
  };
}

export type AuditEvidenceState = ReturnType<typeof useAuditEvidence>;
export const AUDIT_ALL_BRANCHES = ALL;
