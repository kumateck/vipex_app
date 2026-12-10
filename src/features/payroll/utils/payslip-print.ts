import {
  PAGE_STYLES,
  createPrintableHtmlDocument,
  getPrintRuntime,
  printViaBrowserPopup,
  printViaDesktop,
} from '@/features/printing';
import type { PayslipDetail } from '../api/payroll.api';
import { formatMoneyPsw } from '../components/payroll-inputs/payroll-input-utils';

/** Text from the database goes into print HTML, so escape it (names can contain `<` or `&`). */
export function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function buildPayslipHtml(input: {
  companyName: string;
  payslipNumber: string;
  employeeName: string;
  employeeNumber: string;
  payrollCycleName: string;
  periodStart?: string | null;
  periodEnd?: string | null;
  paymentDate?: string | null;
  currencyCode: string;
  basePayPsw: number;
  grossPayPsw: number;
  totalDeductionsPsw: number;
  netPayPsw: number;
  items: Array<{
    name: string;
    code: string;
    amount: string;
    itemType: number;
    source?: string | null;
  }>;
}) {
  const bodyHtml = `
    <div>
      <h1>${escapeHtml(input.companyName)}</h1>
      <h2>Payslip ${escapeHtml(input.payslipNumber)}</h2>
      <div class="meta">
        <div class="meta-box">
          <strong>Employee</strong><br />
          ${escapeHtml(input.employeeName)}<br />
          ${escapeHtml(input.employeeNumber)}
        </div>
        <div class="meta-box">
          <strong>Payroll Period</strong><br />
          ${escapeHtml(input.payrollCycleName)}<br />
          ${input.periodStart?.slice(0, 10) ?? '-'} to ${input.periodEnd?.slice(0, 10) ?? '-'}<br />
          Payment date: ${input.paymentDate?.slice(0, 10) ?? '-'}
        </div>
      </div>
      <table>
        <thead>
          <tr>
            <th>Code</th>
            <th>Description</th>
            <th>Source</th>
            <th>Type</th>
            <th>Amount</th>
          </tr>
        </thead>
        <tbody>
          ${input.items
            .map(
              (item) => `<tr>
            <td>${escapeHtml(item.code)}</td>
            <td>${escapeHtml(item.name)}</td>
            <td>${escapeHtml(item.source ?? '-')}</td>
            <td>${item.itemType === 1 ? 'Deduction' : 'Earning'}</td>
            <td>${item.amount}</td>
          </tr>`,
            )
            .join('')}
        </tbody>
      </table>
      <div class="summary">
        <div class="summary-row"><span>Base Pay</span><strong>${formatMoneyPsw(input.basePayPsw, input.currencyCode)}</strong></div>
        <div class="summary-row"><span>Gross Pay</span><strong>${formatMoneyPsw(input.grossPayPsw, input.currencyCode)}</strong></div>
        <div class="summary-row"><span>Total Deductions</span><strong>${formatMoneyPsw(input.totalDeductionsPsw, input.currencyCode)}</strong></div>
        <div class="summary-row"><span>Net Pay</span><strong>${formatMoneyPsw(input.netPayPsw, input.currencyCode)}</strong></div>
      </div>
    </div>
  `;

  return createPrintableHtmlDocument({
    title: input.payslipNumber,
    pageStyle: `
      ${PAGE_STYLES['invoice-a5']}
      body { font-family: Arial, sans-serif; padding: 24px; color: #111827; }
      h1, h2, h3 { margin: 0 0 12px; }
      .meta { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; margin-bottom: 24px; }
      .meta-box { border: 1px solid #d1d5db; padding: 12px; border-radius: 8px; }
      table { width: 100%; border-collapse: collapse; margin: 16px 0; }
      th, td { border: 1px solid #d1d5db; padding: 8px; text-align: left; font-size: 12px; }
      th { background: #f3f4f6; }
      .summary { margin-top: 24px; width: 320px; margin-left: auto; }
      .summary-row { display: flex; justify-content: space-between; padding: 6px 0; border-bottom: 1px solid #e5e7eb; }
    `,
    bodyHtml,
  });
}

/** Same template, layout and desktop-then-browser fallback as before. */
export async function printPayslip(data: PayslipDetail, companyName: string) {
  const html = buildPayslipHtml({
    companyName,
    payslipNumber: data.payslipNumber,
    employeeName: data.employeeName,
    employeeNumber: data.employeeNumber,
    payrollCycleName: data.payrollCycleName,
    periodStart: data.periodStart,
    periodEnd: data.periodEnd,
    paymentDate: data.paymentDate,
    currencyCode: data.currencyCode,
    basePayPsw: data.basePayPsw,
    grossPayPsw: data.grossPayPsw,
    totalDeductionsPsw: data.totalDeductionsPsw,
    netPayPsw: data.netPayPsw,
    items: (data.items ?? []).map((item) => ({
      name: item.name,
      code: item.code,
      amount: formatMoneyPsw(item.amountPsw, data.currencyCode),
      itemType: item.itemType,
      source: item.source,
    })),
  });
  if (getPrintRuntime() === 'desktop') {
    const result = await printViaDesktop({ html, layout: 'invoice-a5', title: data.payslipNumber });
    if (result.ok) return;
  }
  printViaBrowserPopup(html);
}
