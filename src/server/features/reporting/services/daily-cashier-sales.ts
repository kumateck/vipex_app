import { CashierType, Payer, PaymentMethod } from '@/db/schemas/enums';
import {
  listDailyCashierSalesSessionsRepo,
  listDailyCashierSalesToBePaidRowsRepo,
  listDailyCashierSalesTransactionsRepo,
} from '../repository';
import { parseDateInput } from './report-date';

export async function getDailyCashierSalesReportSvc(input: {
  companyId: string;
  branchId?: string | null;
  viewerUserId: string;
  canSelectCashier: boolean;
  date: string;
  requestedBranchId?: string | null;
  locationId?: string | null;
  cashierUserId?: string | null;
  cashierType?: number | null;
}) {
  const reportDate = parseDateInput(input.date);
  const effectiveCashierUserId = input.canSelectCashier
    ? (input.cashierUserId ?? null)
    : input.viewerUserId;

  const sessions = await listDailyCashierSalesSessionsRepo({
    companyId: input.companyId,
    date: reportDate,
    branchId: input.branchId ?? null,
    locationId: input.locationId ?? null,
  });

  const scopedSessions = effectiveCashierUserId
    ? sessions.filter((session) => session.cashierId === effectiveCashierUserId)
    : sessions;

  const sessionIds = scopedSessions.map((session) => session.id);
  const transactions = await listDailyCashierSalesTransactionsRepo({
    sessionIds,
    cashierType: input.cashierType ?? null,
  });
  const shouldIncludeToBePaid =
    input.cashierType === null ||
    input.cashierType === undefined ||
    input.cashierType === CashierType.SENDING ||
    input.cashierType === CashierType.FULL;
  const toBePaidRows = shouldIncludeToBePaid
    ? await listDailyCashierSalesToBePaidRowsRepo({
        companyId: input.companyId,
        date: reportDate,
        branchId: input.branchId ?? null,
        locationId: input.locationId ?? null,
        cashierUserId: effectiveCashierUserId,
      })
    : [];
  const toBePaidSessionIds = new Set(
    toBePaidRows.flatMap((row) => (row.sessionId ? [row.sessionId] : [])),
  );

  const sessionById = new Map(scopedSessions.map((session) => [session.id, session]));
  const transactionsBySessionId = new Map<string, typeof transactions>();
  for (const transaction of transactions) {
    if (!transaction.sessionId) continue;
    const current = transactionsBySessionId.get(transaction.sessionId) ?? [];
    current.push(transaction);
    transactionsBySessionId.set(transaction.sessionId, current);
  }

  const sessionRows = scopedSessions
    .map((session) => {
      const sessionTransactions = transactionsBySessionId.get(session.id) ?? [];
      const totals = {
        transactionCount: sessionTransactions.length,
        grossPsw: 0,
        netPsw: 0,
        taxPsw: 0,
        cashPsw: 0,
        mtnPsw: 0,
        telecelPsw: 0,
        airtelPsw: 0,
        creditPsw: 0,
      };

      for (const transaction of sessionTransactions) {
        totals.grossPsw += Number(transaction.grossAmountPsw ?? 0);
        totals.netPsw += Number(transaction.netAmountPsw ?? 0);
        totals.taxPsw += Number(transaction.taxTotalPsw ?? 0);
        if (transaction.method === PaymentMethod.CASH)
          totals.cashPsw += Number(transaction.grossAmountPsw ?? 0);
        if (transaction.method === PaymentMethod.MTN)
          totals.mtnPsw += Number(transaction.grossAmountPsw ?? 0);
        if (transaction.method === PaymentMethod.TELECEL)
          totals.telecelPsw += Number(transaction.grossAmountPsw ?? 0);
        if (transaction.method === PaymentMethod.AIRTEL)
          totals.airtelPsw += Number(transaction.grossAmountPsw ?? 0);
        if (transaction.method === PaymentMethod.CREDIT)
          totals.creditPsw += Number(transaction.grossAmountPsw ?? 0);
      }

      return {
        id: session.id,
        cashierId: session.cashierId,
        cashierName: session.cashierName,
        branchId: session.branchId,
        branchName: session.branchName,
        locationId: session.locationId,
        locationName: session.locationName,
        scheduledStartTime: session.scheduledStartTime.toISOString(),
        scheduledEndTime: session.scheduledEndTime.toISOString(),
        actualStartTime: session.actualStartTime?.toISOString() ?? null,
        actualEndTime: session.actualEndTime?.toISOString() ?? null,
        status: session.status,
        openingBalancePsw: Number(session.openingBalancePsw ?? 0),
        closingBalancePsw:
          session.closingBalancePsw !== null && session.closingBalancePsw !== undefined
            ? Number(session.closingBalancePsw)
            : null,
        totals,
      };
    })
    .filter((session) => session.totals.transactionCount > 0 || toBePaidSessionIds.has(session.id));

  const transactionRows = transactions
    .map((transaction) => {
      const session = transaction.sessionId ? sessionById.get(transaction.sessionId) : null;
      return {
        paymentId: transaction.paymentId,
        sessionId: transaction.sessionId,
        parcelId: transaction.parcelId,
        bookingCode: transaction.bookingCode,
        trackingCode: transaction.trackingCode,
        sourceBranchId: transaction.sourceBranchId,
        sourceBranchName: transaction.sourceBranchName,
        destinationBranchId: transaction.destinationBranchId,
        destinationBranchName: transaction.destinationBranchName,
        parcelDetails: transaction.parcelDetails,
        parcelContent: transaction.parcelContent,
        payerName:
          transaction.payer === Payer.SENDER
            ? (transaction.senderName ?? '-')
            : (transaction.receiverName ?? '-'),
        payerTelephone:
          transaction.payer === Payer.SENDER
            ? (transaction.senderTelephone ?? null)
            : (transaction.receiverTelephone ?? null),
        whoPaid: getDailyCashierSalesWhoPaid(transaction.cashierType, transaction.payer),
        cashierId: session?.cashierId ?? null,
        cashierName: session?.cashierName ?? '-',
        branchId: session?.branchId ?? null,
        branchName: session?.branchName ?? '-',
        locationId: session?.locationId ?? null,
        locationName: session?.locationName ?? null,
        cashierType: transaction.cashierType,
        method: transaction.method,
        component: transaction.component,
        payer: transaction.payer,
        grossAmountPsw: Number(transaction.grossAmountPsw ?? 0),
        netAmountPsw: Number(transaction.netAmountPsw ?? 0),
        taxTotalPsw: Number(transaction.taxTotalPsw ?? 0),
        receivedAt: transaction.receivedAt.toISOString(),
        receiptNo: transaction.receiptNo,
      };
    })
    .sort((a, b) => a.receivedAt.localeCompare(b.receivedAt));

  const totals = {
    sessions: sessionRows.length,
    transactions: transactionRows.length,
    toBePaidPsw: toBePaidRows.reduce((sum, row) => sum + Number(row.plannedToBePaidPsw ?? 0), 0),
    grossPsw: 0,
    netPsw: 0,
    taxPsw: 0,
  };

  const paymentModeTotals = {
    cashPsw: 0,
    mtnPsw: 0,
    telecelPsw: 0,
    airtelPsw: 0,
    creditPsw: 0,
  };

  const cashierTypeTotals = {
    senderPsw: 0,
    receiverPsw: 0,
    deliveryPsw: 0,
  };

  for (const row of transactionRows) {
    totals.grossPsw += row.grossAmountPsw;
    totals.netPsw += row.netAmountPsw;
    totals.taxPsw += row.taxTotalPsw;

    if (row.method === PaymentMethod.CASH) paymentModeTotals.cashPsw += row.grossAmountPsw;
    if (row.method === PaymentMethod.MTN) paymentModeTotals.mtnPsw += row.grossAmountPsw;
    if (row.method === PaymentMethod.TELECEL) paymentModeTotals.telecelPsw += row.grossAmountPsw;
    if (row.method === PaymentMethod.AIRTEL) paymentModeTotals.airtelPsw += row.grossAmountPsw;
    if (row.method === PaymentMethod.CREDIT) paymentModeTotals.creditPsw += row.grossAmountPsw;

    if (
      row.cashierType === CashierType.SENDING ||
      (row.cashierType === CashierType.FULL && row.payer === Payer.SENDER)
    )
      cashierTypeTotals.senderPsw += row.grossAmountPsw;
    if (
      row.cashierType === CashierType.TOBEPAID ||
      (row.cashierType === CashierType.FULL && row.payer === Payer.RECIPIENT)
    )
      cashierTypeTotals.receiverPsw += row.grossAmountPsw;
    if (row.cashierType === CashierType.DELIVERY)
      cashierTypeTotals.deliveryPsw += row.grossAmountPsw;
  }

  return {
    filters: {
      date: input.date,
      branchId: input.branchId ?? null,
      requestedBranchId: input.requestedBranchId ?? null,
      locationId: input.locationId ?? null,
      cashierUserId: effectiveCashierUserId,
      cashierType: input.cashierType ?? null,
    },
    generatedAt: new Date().toISOString(),
    totals,
    paymentModeTotals,
    cashierTypeTotals,
    sessions: sessionRows,
    transactions: transactionRows,
    toBePaidRows: toBePaidRows.map((row) => ({
      parcelId: row.parcelId,
      sessionId: row.sessionId,
      bookingCode: row.bookingCode,
      parcelDetails: row.parcelDetails,
      parcelContent: row.parcelContent,
      senderName: row.senderName,
      senderTelephone: row.senderTelephone,
      receiverName: row.receiverName,
      receiverTelephone: row.receiverTelephone,
      plannedToBePaidPsw: Number(row.plannedToBePaidPsw ?? 0),
      createdAt: row.createdAt.toISOString(),
    })),
  };
}

function getDailyCashierSalesWhoPaid(cashierType: number, payer: number) {
  if (cashierType === CashierType.DELIVERY) return 'Delivery';
  if (cashierType === CashierType.SENDING) return 'Sender';
  return payer === Payer.SENDER ? 'Sender' : 'Receiver';
}
