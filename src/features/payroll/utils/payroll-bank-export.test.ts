import { describe, expect, it } from 'bun:test';
import type { PayrollBankExportRow } from '../api/payroll.api';
import { bankExportCsvRows, paymentMethod, payslipMoney } from './payroll-bank-export';

describe('payroll bank export', () => {
  it('keeps the header and column order banks receive', () => {
    const row = {
      payslipNumber: 'PS-1',
      employeeNumber: 'E-7',
      employeeName: 'Ama Mensah',
      paymentMethod: 'mobile_money',
      bankName: null,
      bankAccountName: null,
      bankAccountNumber: null,
      mobileMoneyNumber: '0240000000',
      netPayPsw: 350000,
      currencyCode: 'GHS',
    } as unknown as PayrollBankExportRow;
    const [header, first] = bankExportCsvRows([row]);
    expect(header?.[0]).toBe('Payslip Number');
    expect(header?.[8]).toBe('Net Pay');
    expect(first).toEqual([
      'PS-1',
      'E-7',
      'Ama Mensah',
      'Mobile Money',
      '',
      '',
      '',
      '0240000000',
      '3500',
      'GHS',
    ]);
  });

  it('labels a missing method and formats pesewas as cedis', () => {
    expect(paymentMethod(null)).toBe('Unspecified');
    expect(payslipMoney(350000)).toContain('3,500.00');
  });
});
