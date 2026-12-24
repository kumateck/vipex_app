import { CashierType } from '@/db/schemas/enums';
import {
  listCashierSessionsForDayRepo,
  listDailyCashierSalesSessionsRepo,
  listDailyCashierSalesToBePaidRowsRepo,
  listDailyCashierSalesTransactionsRepo,
  listSessionTransactionsRepo,
} from '../repository';
import { parseDateInput } from './report-date';

export async function getCashierDaySessionsReportSvc(input: {
  companyId: string;
  cashierId: string;
  date: string;
  branchId?: string | null;
  includeTransactions?: boolean;
}) {
  const reportDate = parseDateInput(input.date);

  const sessions = await listCashierSessionsForDayRepo({
    companyId: input.companyId,
    cashierId: input.cashierId,
    date: reportDate,
    branchId: input.branchId ?? null,
  });

  const sessionIds = sessions.map((session) => session.id);
  const transactions =
    sessionIds.length && input.includeTransactions !== false
      ? await listSessionTransactionsRepo(sessionIds)
      : [];

  const transactionsBySession = new Map<string, typeof transactions>();
  for (const transaction of transactions) {
    if (!transaction.sessionId) continue;
    const current = transactionsBySession.get(transaction.sessionId) ?? [];
    current.push(transaction);
    transactionsBySession.set(transaction.sessionId, current);
  }

  return {
    cashierId: input.cashierId,
    date: input.date,
    sessions: sessions.map((session) => {
      const sessionTransactions = transactionsBySession.get(session.id) ?? [];
      const totalGrossPsw = sessionTransactions.reduce((sum, tx) => sum + tx.grossAmountPsw, 0);
      const totalNetPsw = sessionTransactions.reduce((sum, tx) => sum + tx.netAmountPsw, 0);
      const totalTaxPsw = sessionTransactions.reduce((sum, tx) => sum + tx.taxTotalPsw, 0);

      return {
        id: session.id,
        cashierId: session.cashierId,
        branchId: session.branchId,
        scheduledStartTime: session.scheduledStartTime.toISOString(),
        actualEndTime: session.actualEndTime ? session.actualEndTime.toISOString() : null,
        openingBalancePsw: session.openingBalancePsw,
        closingBalancePsw: session.closingBalancePsw,
        status: session.status,
        transactionCount: sessionTransactions.length,
        totalGrossPsw,
        totalNetPsw,
        totalTaxPsw,
        transactions: sessionTransactions.map((tx) => ({
          paymentId: tx.paymentId,
          parcelId: tx.parcelId,
          trackingCode: tx.trackingCode,
          method: tx.method,
          component: tx.component,
          payer: tx.payer,
          cashierType: tx.cashierType,
          grossAmountPsw: tx.grossAmountPsw,
          netAmountPsw: tx.netAmountPsw,
          taxTotalPsw: tx.taxTotalPsw,
          receivedAt: tx.receivedAt.toISOString(),
          receiptNo: tx.receiptNo,
        })),
      };
    }),
  };
}

export async function listDailyCashierSalesCashiersSvc(input: {
  companyId: string;
  branchId?: string | null;
  canSelectCashier: boolean;
  date: string;
  locationId?: string | null;
  cashierType?: number | null;
}) {
  if (!input.canSelectCashier) {
    return [];
  }

  const reportDate = parseDateInput(input.date);
  const sessions = await listDailyCashierSalesSessionsRepo({
    companyId: input.companyId,
    date: reportDate,
    branchId: input.branchId ?? null,
    locationId: input.locationId ?? null,
  });

  if (input.cashierType === null || input.cashierType === undefined) {
    return uniqueCashiersFromSessions(sessions);
  }

  const transactions = await listDailyCashierSalesTransactionsRepo({
    sessionIds: sessions.map((session) => session.id),
    cashierType: input.cashierType,
  });
  const matchingSessionIds = new Set(
    transactions.flatMap((transaction) => (transaction.sessionId ? [transaction.sessionId] : [])),
  );
  if (input.cashierType === CashierType.SENDING || input.cashierType === CashierType.FULL) {
    const toBePaidRows = await listDailyCashierSalesToBePaidRowsRepo({
      companyId: input.companyId,
      date: reportDate,
      branchId: input.branchId ?? null,
      locationId: input.locationId ?? null,
    });
    for (const row of toBePaidRows) {
      if (row.sessionId) matchingSessionIds.add(row.sessionId);
    }
  }

  return uniqueCashiersFromSessions(
    sessions.filter((session) => matchingSessionIds.has(session.id)),
  );
}

function uniqueCashiersFromSessions(sessions: Array<{ cashierId: string; cashierName: string }>) {
  const byCashier = new Map<string, { id: string; name: string }>();
  for (const session of sessions) {
    byCashier.set(session.cashierId, {
      id: session.cashierId,
      name: session.cashierName,
    });
  }

  return Array.from(byCashier.values()).sort((a, b) => a.name.localeCompare(b.name));
}
