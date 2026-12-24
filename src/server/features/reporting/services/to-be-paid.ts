import { BadRequest } from '@/server/utils/http-error';
import {
  listToBePaidCollectionsReconciliationReportRowsRepo,
  listToBePaidOutstandingReportRowsRepo,
} from '../repository';
import { parseDateInput } from './report-date';

export async function getOutstandingToBePaidReportSvc(input: {
  companyId: string;
  sourceBranchId?: string | null;
  destinationBranchId?: string | null;
  from?: string | null;
  to?: string | null;
}) {
  const from = input.from ? parseDateInput(input.from) : null;
  const to = input.to ? parseDateInput(input.to, true) : null;
  if (from && to && to < from) {
    throw BadRequest('Invalid date range');
  }

  const rows = await listToBePaidOutstandingReportRowsRepo({
    companyId: input.companyId,
    sourceBranchId: input.sourceBranchId ?? null,
    destinationBranchId: input.destinationBranchId ?? null,
    from,
    to,
  });

  return {
    filters: {
      ...input,
      from: from?.toISOString() ?? null,
      to: to?.toISOString() ?? null,
    },
    generatedAt: new Date().toISOString(),
    totals: {
      parcels: rows.length,
      plannedToBePaidPsw: rows.reduce((sum, row) => sum + row.plannedToBePaidPsw, 0),
      paidPrincipalPsw: rows.reduce((sum, row) => sum + row.paidPrincipalPsw, 0),
      outstandingPsw: rows.reduce((sum, row) => sum + row.outstandingPsw, 0),
    },
    rows: rows.map((row) => ({
      ...row,
      createdAt: row.createdAt.toISOString(),
    })),
  };
}

export async function getToBePaidCollectionsReconciliationReportSvc(input: {
  companyId: string;
  sourceBranchId?: string | null;
  destinationBranchId?: string | null;
  from?: string | null;
  to?: string | null;
}) {
  const from = input.from ? parseDateInput(input.from) : null;
  const to = input.to ? parseDateInput(input.to, true) : null;
  if (from && to && to < from) {
    throw BadRequest('Invalid date range');
  }

  const rows = await listToBePaidCollectionsReconciliationReportRowsRepo({
    companyId: input.companyId,
    sourceBranchId: input.sourceBranchId ?? null,
    destinationBranchId: input.destinationBranchId ?? null,
    from,
    to,
  });

  return {
    filters: {
      ...input,
      from: from?.toISOString() ?? null,
      to: to?.toISOString() ?? null,
    },
    generatedAt: new Date().toISOString(),
    totals: {
      parcels: rows.length,
      plannedToBePaidPsw: rows.reduce((sum, row) => sum + row.plannedToBePaidPsw, 0),
      collectedPrincipalPsw: rows.reduce((sum, row) => sum + row.collectedPrincipalPsw, 0),
      creditedPrincipalPsw: rows.reduce((sum, row) => sum + row.creditedPrincipalPsw, 0),
      recognizedPrincipalPsw: rows.reduce((sum, row) => sum + row.recognizedPrincipalPsw, 0),
      outstandingPsw: rows.reduce((sum, row) => sum + row.outstandingPsw, 0),
      variancePsw: rows.reduce((sum, row) => sum + row.variancePsw, 0),
    },
    rows: rows.map((row) => ({
      ...row,
      createdAt: row.createdAt.toISOString(),
    })),
  };
}
