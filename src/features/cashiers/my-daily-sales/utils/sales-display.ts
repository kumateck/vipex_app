import { dailySaleDetails, type MyDailySalesReport } from '@/shared/reporting';
import type { SaleRow } from '../types';

const money = new Intl.NumberFormat('en-GH', { style: 'currency', currency: 'GHS' });
const format = (psw: number) => money.format(psw / 100);

export function salesDisplay(report: MyDailySalesReport) {
  const { totals, transactions, byMethod } = report;
  const rows: SaleRow[] = transactions.map((row) => ({
    ...row,
    ...dailySaleDetails(row),
    amount: format(row.grossAmountPsw),
  }));
  const summary = [
    { label: 'Gross payments', value: format(totals.grossPsw) },
    { label: 'Net payments', value: format(totals.netPsw) },
    { label: 'Credit issued', value: format(totals.creditPsw) },
    { label: 'Tax', value: format(totals.taxPsw) },
    { label: 'Posted payments', value: String(totals.posted) },
    { label: 'Voided payments', value: String(totals.voided) },
  ];
  const methods = byMethod.map((item) => ({
    label: item.label,
    value: format(item.grossPsw),
  }));
  return { rows, summary, methods };
}
