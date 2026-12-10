import type { CustomerPerformanceReport, CustomerPerformanceRow } from '@/shared/reporting';

function ratioPct(numerator: number, denominator: number) {
  return denominator ? (100 * numerator) / denominator : null;
}

export function summarizeCustomerPayments(
  rows: CustomerPerformanceRow[],
  previousTotalPaidPsw: number,
  previousPeriod: { previousFrom: string; previousTo: string },
): Pick<CustomerPerformanceReport, 'summary' | 'kpis'> {
  const summary = {
    payingCustomers: rows.length,
    senderPaidPsw: 0,
    receiverPaidPsw: 0,
    totalPaidPsw: 0,
  };
  let repeatCustomers = 0;
  let topTenPaidPsw = 0;
  for (const [index, row] of rows.entries()) {
    summary.senderPaidPsw += row.senderPaidPsw;
    summary.receiverPaidPsw += row.receiverPaidPsw;
    summary.totalPaidPsw += row.totalPaidPsw;
    if (row.paidParcels >= 2) repeatCustomers++;
    if (index < 10) topTenPaidPsw += row.totalPaidPsw;
  }

  const { totalPaidPsw, payingCustomers } = summary;
  return {
    summary,
    kpis: {
      averagePerCustomerPsw: payingCustomers ? totalPaidPsw / payingCustomers : null,
      senderSharePct: ratioPct(summary.senderPaidPsw, totalPaidPsw),
      receiverSharePct: ratioPct(summary.receiverPaidPsw, totalPaidPsw),
      repeatCustomers,
      repeatCustomerRatePct: ratioPct(repeatCustomers, payingCustomers),
      topTenSharePct: ratioPct(topTenPaidPsw, totalPaidPsw),
      previousTotalPaidPsw,
      collectionGrowthPct: ratioPct(totalPaidPsw - previousTotalPaidPsw, previousTotalPaidPsw),
      previousFrom: previousPeriod.previousFrom.slice(0, 10),
      previousTo: previousPeriod.previousTo.slice(0, 10),
    },
  };
}
