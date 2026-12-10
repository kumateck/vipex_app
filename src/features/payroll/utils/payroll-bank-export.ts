import type { PayrollBankExportRow } from '../api/payroll.api';

function escapeCsv(value: string | number) {
  const text = String(value ?? '');
  return text.includes(',') || text.includes('"') || text.includes('\n')
    ? `"${text.replaceAll('"', '""')}"`
    : text;
}

export function downloadCsv(filename: string, rows: string[][]) {
  const blob = new Blob([rows.map((row) => row.map(escapeCsv).join(',')).join('\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function payslipMoney(amount: number) {
  return new Intl.NumberFormat('en-GH', { style: 'currency', currency: 'GHS' }).format(
    Number(amount ?? 0) / 100,
  );
}

export function paymentMethod(value?: string | null) {
  return value
    ? value.replaceAll('_', ' ').replace(/\b\w/g, (match) => match.toUpperCase())
    : 'Unspecified';
}

const BANK_EXPORT_HEADER = [
  'Payslip Number',
  'Employee Number',
  'Employee Name',
  'Payment Method',
  'Bank Name',
  'Account Name',
  'Account Number',
  'Mobile Money Number',
  'Net Pay',
  'Currency',
];

/** Bank export CSV rows in the column order banks receive today. */
export function bankExportCsvRows(rows: PayrollBankExportRow[]): string[][] {
  return [
    BANK_EXPORT_HEADER,
    ...rows.map((row) => [
      row.payslipNumber ?? '',
      row.employeeNumber,
      row.employeeName,
      paymentMethod(row.paymentMethod),
      row.bankName ?? '',
      row.bankAccountName ?? '',
      row.bankAccountNumber ?? '',
      row.mobileMoneyNumber ?? '',
      String(Number(row.netPayPsw ?? 0) / 100),
      row.currencyCode,
    ]),
  ];
}
