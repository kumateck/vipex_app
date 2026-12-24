import { BadRequest } from '@/server/utils/http-error';
import {
  listDailyCashConfirmationReportRowsRepo,
  listExpenseByCategoryDetailRowsRepo,
  listExpenseByCategorySummaryRowsRepo,
} from '../repository';
import { parseDateInput } from './report-date';

export async function getDailyCashConfirmationReportSvc(input: {
  companyId: string;
  branchId?: string | null;
  from: string;
  to: string;
  status?: number | null;
}) {
  const from = parseDateInput(input.from);
  const to = parseDateInput(input.to, true);
  if (to < from) {
    throw BadRequest('Invalid date range');
  }

  const rows = await listDailyCashConfirmationReportRowsRepo({
    companyId: input.companyId,
    branchId: input.branchId ?? null,
    from,
    to,
    status: input.status ?? null,
  });

  return {
    filters: { ...input, from: from.toISOString(), to: to.toISOString() },
    generatedAt: new Date().toISOString(),
    totals: {
      confirmations: rows.length,
      expectedCashPsw: rows.reduce((sum, row) => sum + row.expectedCashPsw, 0),
      countedCashPsw: rows.reduce((sum, row) => sum + row.countedCashPsw, 0),
      shortagePsw: rows.reduce((sum, row) => sum + row.shortagePsw, 0),
      overagePsw: rows.reduce((sum, row) => sum + row.overagePsw, 0),
      confirmed: rows.filter((row) => row.status >= 1).length,
      posted: rows.filter((row) => row.status === 2).length,
    },
    rows: rows.map((row) => ({
      ...row,
      confirmationDate: row.confirmationDate.toISOString(),
      confirmedAt: row.confirmedAt?.toISOString() ?? null,
      postedAt: row.postedAt?.toISOString() ?? null,
      createdAt: row.createdAt.toISOString(),
    })),
  };
}

export async function getExpenseByCategoryReportSvc(input: {
  companyId: string;
  branchId?: string | null;
  from: string;
  to: string;
  status?: number | null;
}) {
  const from = parseDateInput(input.from);
  const to = parseDateInput(input.to, true);
  if (to < from) {
    throw BadRequest('Invalid date range');
  }

  const [summaryRows, detailRows] = await Promise.all([
    listExpenseByCategorySummaryRowsRepo({
      companyId: input.companyId,
      branchId: input.branchId ?? null,
      from,
      to,
      status: input.status ?? null,
    }),
    listExpenseByCategoryDetailRowsRepo({
      companyId: input.companyId,
      branchId: input.branchId ?? null,
      from,
      to,
      status: input.status ?? null,
    }),
  ]);

  return {
    filters: { ...input, from: from.toISOString(), to: to.toISOString() },
    generatedAt: new Date().toISOString(),
    totals: {
      categories: summaryRows.length,
      requests: detailRows.length,
      totalAmountPsw: detailRows.reduce((sum, row) => sum + row.amountPsw, 0),
      approvedPsw: detailRows
        .filter((row) => row.status === 2)
        .reduce((sum, row) => sum + row.amountPsw, 0),
      paidPsw: detailRows
        .filter((row) => row.status === 4)
        .reduce((sum, row) => sum + row.amountPsw, 0),
      postedPsw: detailRows
        .filter((row) => row.status === 5)
        .reduce((sum, row) => sum + row.amountPsw, 0),
    },
    summaryRows,
    detailRows: detailRows.map((row) => ({
      ...row,
      paidAt: row.paidAt?.toISOString() ?? null,
      postedAt: row.postedAt?.toISOString() ?? null,
      createdAt: row.createdAt.toISOString(),
    })),
  };
}
