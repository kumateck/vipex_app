import type { PrintableReportDocumentProps } from '@/features/reporting/components/printable-report-document';
import { formatCount, formatMoney } from '@/features/reporting/parcel-analytics/utils/format';
import { formatDateTime } from '@/lib/dates';
import type {
  CustomerOverdueAmounts,
  CustomerOverdueBand,
  CustomerOverdueReport,
  InactiveCustomersReport,
} from '@/shared/reporting';

export const inactiveCustomersTitle = 'Inactive Customers';
export const customerOverdueTitle = 'Customer Overdue Balances';

export const overdueBandLabels: Record<CustomerOverdueBand, string> = {
  all: 'All overdue balances',
  '1-30': '1–30 days',
  '31-60': '31–60 days',
  '61-90': '61–90 days',
  '91+': '91+ days',
};

export function inactiveCustomersDocument(
  companyName: string,
  report: InactiveCustomersReport,
): PrintableReportDocumentProps {
  const { branchName, generatedAt, inactiveDays, inactiveSince, rows } = report;
  return {
    companyName,
    title: inactiveCustomersTitle,
    paperSize: 'A4',
    subtitle:
      'Previously paying customers with no recorded parcel payment inside the selected window.',
    generatedAt,
    filters: [
      { label: 'Payment branch', value: branchName },
      { label: 'Inactivity window', value: `${inactiveDays} days` },
      { label: 'Last payment before', value: formatDateTime(inactiveSince) },
    ],
    sections: [
      { heading: 'Summary', headers: ['Inactive customers'], rows: [[formatCount(rows.length)]] },
      {
        heading: 'Inactive customers',
        headers: ['Customer', 'Telephone', 'Last payment', 'Days since payment'],
        rows: rows.map((row) => [
          row.customerName,
          row.telephone ?? '—',
          formatDateTime(row.lastPaymentAt),
          formatCount(row.daysSincePayment),
        ]),
      },
    ],
  };
}

const overdueAmountHeaders = ['1–30 days', '31–60 days', '61–90 days', '91+ days', 'Total overdue'];

function formatOverdueAmounts(amounts: CustomerOverdueAmounts) {
  return [
    amounts.bucket1To30Psw,
    amounts.bucket31To60Psw,
    amounts.bucket61To90Psw,
    amounts.bucket91PlusPsw,
    amounts.overduePsw,
  ].map(formatMoney);
}

export function customerOverdueDocument(
  companyName: string,
  report: CustomerOverdueReport,
): PrintableReportDocumentProps {
  const { asOfDate, generatedAt, filters, rows, summary } = report;
  return {
    companyName,
    title: customerOverdueTitle,
    paperSize: 'A4',
    subtitle:
      'Days overdue are measured from each charge date plus the customer’s current payment terms.',
    generatedAt,
    filters: [
      { label: 'As of (Ghana)', value: asOfDate },
      { label: 'Scope', value: 'Company-wide' },
      { label: 'Days overdue', value: overdueBandLabels[filters.band] },
      { label: 'Customer search', value: filters.customerSearch ?? 'All customers' },
    ],
    sections: [
      {
        heading: 'Summary',
        headers: ['Customers', ...overdueAmountHeaders],
        rows: [[formatCount(rows.length), ...formatOverdueAmounts(summary)]],
      },
      {
        heading: 'Overdue balances by customer',
        headers: ['Customer', 'Telephone', 'Oldest due date', ...overdueAmountHeaders],
        rows: rows.map((row) => [
          row.customerName,
          row.telephone ?? '—',
          row.oldestDueDate,
          ...formatOverdueAmounts(row),
        ]),
      },
    ],
  };
}
