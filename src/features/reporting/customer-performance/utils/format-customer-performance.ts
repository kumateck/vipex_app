import {
  formatCount,
  formatMoney,
  formatPercent,
} from '@/features/reporting/parcel-analytics/utils/format';
import type {
  CustomerPaymentRole,
  CustomerPerformanceReport,
  CustomerPerformanceRow,
} from '@/shared/reporting';

export const customerPerformanceRoleLabels: Record<CustomerPaymentRole, string> = {
  all: 'All payments',
  sender: 'Sender payments',
  receiver: 'Receiver payments',
};

export const customerPerformanceAttributionNote =
  'Receiver payments without a linked signed handover use the parcel’s recorded primary receiver.';

export const customerPerformanceHeaders = [
  'Rank',
  'Customer',
  'Telephone',
  'Paid as',
  'Paid parcels',
  'Sender paid',
  'Receiver paid',
  'Total paid',
];

export function formatCustomerPerformanceRow(row: CustomerPerformanceRow, rank: number) {
  const role =
    row.senderPaidPsw > 0 && row.receiverPaidPsw > 0
      ? 'Both'
      : row.senderPaidPsw > 0
        ? 'Sender'
        : 'Receiver';
  return [
    formatCount(rank),
    row.customerName,
    row.telephone ?? '—',
    role,
    formatCount(row.paidParcels),
    formatMoney(row.senderPaidPsw),
    formatMoney(row.receiverPaidPsw),
    formatMoney(row.totalPaidPsw),
  ];
}

export function formatCustomerPerformanceSummary(summary: CustomerPerformanceReport['summary']) {
  return [
    { label: 'Paying customers', value: formatCount(summary.payingCustomers) },
    { label: 'Sender paid', value: formatMoney(summary.senderPaidPsw) },
    { label: 'Receiver paid', value: formatMoney(summary.receiverPaidPsw) },
    { label: 'Total paid', value: formatMoney(summary.totalPaidPsw) },
  ];
}

function percentage(value: number | null) {
  return value === null ? '—' : formatPercent(value);
}

export function formatCustomerPerformanceKpis(kpis: CustomerPerformanceReport['kpis']) {
  return [
    {
      label: 'Average paid per customer',
      value: kpis.averagePerCustomerPsw === null ? '—' : formatMoney(kpis.averagePerCustomerPsw),
    },
    {
      label: 'Sender / receiver share',
      value: `${percentage(kpis.senderSharePct)} / ${percentage(kpis.receiverSharePct)}`,
    },
    {
      label: 'Repeat payer rate',
      value:
        kpis.repeatCustomerRatePct === null
          ? '—'
          : `${percentage(kpis.repeatCustomerRatePct)} (${formatCount(kpis.repeatCustomers)})`,
    },
    { label: 'Top 10 customer share', value: percentage(kpis.topTenSharePct) },
    { label: 'Previous period collected', value: formatMoney(kpis.previousTotalPaidPsw) },
    { label: 'Collection growth', value: percentage(kpis.collectionGrowthPct) },
  ];
}
