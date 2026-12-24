import { BadRequest } from '@/server/utils/http-error';
import { listJournalLinesForReportingRepo } from '@/server/features/accounting/repository';
import { AccountClass } from '@/db/schemas/enums';
import {
  categorizeShiftRevenueMethod,
  listShiftRevenueSessionsRepo,
  listShiftRevenueTransactionRowsRepo,
} from '../repository';
import { parseDateInput } from './report-date';

export async function getShiftRevenueReportSvc(input: {
  companyId: string;
  branchId?: string | null;
  locationId?: string | null;
  shiftSessionId?: string | null;
  from: string;
  to: string;
}) {
  const from = parseDateInput(input.from);
  const to = parseDateInput(input.to, true);
  if (to < from) {
    throw BadRequest('Invalid date range');
  }

  const sessions = await listShiftRevenueSessionsRepo({
    companyId: input.companyId,
    branchId: input.branchId ?? null,
    shiftSessionId: input.shiftSessionId ?? null,
    from,
    to,
  });
  const transactions = await listShiftRevenueTransactionRowsRepo(
    sessions.map((session) => session.id),
  );

  const transactionsBySessionId = new Map<string, typeof transactions>();
  for (const transaction of transactions) {
    if (!transaction.sessionId) continue;
    const current = transactionsBySessionId.get(transaction.sessionId) ?? [];
    current.push(transaction);
    transactionsBySessionId.set(transaction.sessionId, current);
  }

  const rows = sessions.map((session) => {
    const sessionTransactions = transactionsBySessionId.get(session.id) ?? [];
    let grossPsw = 0;
    let netPsw = 0;
    let taxPsw = 0;
    let cashPsw = 0;
    let mobileMoneyPsw = 0;
    let creditPsw = 0;

    for (const transaction of sessionTransactions) {
      grossPsw += Number(transaction.grossAmountPsw ?? 0);
      netPsw += Number(transaction.netAmountPsw ?? 0);
      taxPsw += Number(transaction.taxTotalPsw ?? 0);
      const bucket = categorizeShiftRevenueMethod(
        transaction.method,
        Number(transaction.netAmountPsw ?? 0),
      );
      cashPsw += bucket.cashPsw;
      mobileMoneyPsw += bucket.mobileMoneyPsw;
      creditPsw += bucket.creditPsw;
    }

    return {
      ...session,
      scheduledStartTime: session.scheduledStartTime.toISOString(),
      scheduledEndTime: session.scheduledEndTime.toISOString(),
      actualStartTime: session.actualStartTime?.toISOString() ?? null,
      actualEndTime: session.actualEndTime?.toISOString() ?? null,
      openingBalancePsw: Number(session.openingBalancePsw ?? 0),
      closingBalancePsw: Number(session.closingBalancePsw ?? 0),
      transactionCount: sessionTransactions.length,
      grossPsw,
      netPsw,
      taxPsw,
      cashPsw,
      mobileMoneyPsw,
      creditPsw,
    };
  });

  return {
    filters: {
      ...input,
      from: from.toISOString(),
      to: to.toISOString(),
    },
    generatedAt: new Date().toISOString(),
    totals: {
      sessions: rows.length,
      transactionCount: rows.reduce((sum, row) => sum + row.transactionCount, 0),
      grossPsw: rows.reduce((sum, row) => sum + row.grossPsw, 0),
      netPsw: rows.reduce((sum, row) => sum + row.netPsw, 0),
      taxPsw: rows.reduce((sum, row) => sum + row.taxPsw, 0),
      cashPsw: rows.reduce((sum, row) => sum + row.cashPsw, 0),
      mobileMoneyPsw: rows.reduce((sum, row) => sum + row.mobileMoneyPsw, 0),
      creditPsw: rows.reduce((sum, row) => sum + row.creditPsw, 0),
    },
    rows,
  };
}

function computeAccountClassSignedBalance(
  accountClass: number,
  debitPsw: number,
  creditPsw: number,
) {
  if (accountClass === AccountClass.EXPENSE || accountClass === AccountClass.ASSET) {
    return debitPsw - creditPsw;
  }
  return creditPsw - debitPsw;
}

export async function getBranchProfitabilityReportSvc(input: {
  companyId: string;
  branchId?: string | null;
  from: string;
  to: string;
}) {
  const dateFrom = parseDateInput(input.from);
  const dateTo = parseDateInput(input.to, true);
  if (dateTo < dateFrom) {
    throw BadRequest('Invalid date range');
  }

  const lines = await listJournalLinesForReportingRepo({
    companyId: input.companyId,
    branchId: input.branchId ?? null,
    dateFrom,
    dateTo,
  });

  const byBranch = new Map<
    string,
    {
      branchId: string;
      branchName: string;
      incomePsw: number;
      expensePsw: number;
      netProfitPsw: number;
      lineCount: number;
    }
  >();

  for (const line of lines) {
    const branchId = line.branchId ?? 'unassigned';
    const branchName = line.branchName ?? 'Unassigned';
    const current = byBranch.get(branchId) ?? {
      branchId,
      branchName,
      incomePsw: 0,
      expensePsw: 0,
      netProfitPsw: 0,
      lineCount: 0,
    };

    const debitPsw = Number(line.debitPsw ?? 0);
    const creditPsw = Number(line.creditPsw ?? 0);

    if (line.accountClass === AccountClass.INCOME) {
      current.incomePsw += computeAccountClassSignedBalance(line.accountClass, debitPsw, creditPsw);
    } else if (line.accountClass === AccountClass.EXPENSE) {
      current.expensePsw += computeAccountClassSignedBalance(
        line.accountClass,
        debitPsw,
        creditPsw,
      );
    }

    current.lineCount += 1;
    byBranch.set(branchId, current);
  }

  const rows = [...byBranch.values()]
    .map((row) => ({
      ...row,
      incomePsw: Math.max(row.incomePsw, 0),
      expensePsw: Math.max(row.expensePsw, 0),
      netProfitPsw: Math.max(row.incomePsw, 0) - Math.max(row.expensePsw, 0),
    }))
    .sort((a, b) => a.branchName.localeCompare(b.branchName));

  return {
    filters: {
      ...input,
      from: dateFrom.toISOString(),
      to: dateTo.toISOString(),
    },
    generatedAt: new Date().toISOString(),
    totals: {
      branches: rows.length,
      incomePsw: rows.reduce((sum, row) => sum + row.incomePsw, 0),
      expensePsw: rows.reduce((sum, row) => sum + row.expensePsw, 0),
      netProfitPsw: rows.reduce((sum, row) => sum + row.netProfitPsw, 0),
    },
    rows,
  };
}
