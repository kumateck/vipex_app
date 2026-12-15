import { useMemo } from 'react';
import { PayrollItemType } from '@/db/schemas/enums';
import {
  useGetPayrollAdjustmentsReportQuery,
  useGetPayrollJournalReconciliationReportQuery,
  useGetPayrollOvertimeReportQuery,
  useGetPayrollRegisterReportQuery,
} from '../../../api/reporting.api';
import type { ReportContext, ReportResult } from '../../types/reports-center.types';
import {
  count,
  formatDateTime,
  formatMoneyPsw,
  optionName,
  orDash,
} from '../../utils/report-format';
import { APPROVAL_STATUS_LABELS } from '../../utils/report-labels';
import { queryState } from './report-hook-helpers';

const approval = (status: number) => APPROVAL_STATUS_LABELS[status] ?? String(status);

function cycleFilter({ options, draft }: ReportContext) {
  return [
    {
      label: 'Payroll cycle',
      value: optionName(options.payrollCycles, draft.payrollCycleId, 'Select a cycle'),
    },
  ];
}

/** Empty message: ask for a cycle until one is chosen. */
function cycleEmpty({ draft }: ReportContext, found: string, prompt: string) {
  return draft.payrollCycleId ? found : prompt;
}

export function usePayrollRegisterReport(context: ReportContext): ReportResult {
  const { applied, access } = context;
  const query = useGetPayrollRegisterReportQuery(
    { payrollCycleId: applied?.payrollCycleId ?? '' },
    { skip: !access.payrollRegister || !applied?.payrollCycleId },
  );
  const data = query.data;
  const sections = useMemo(
    () => [
      {
        heading: 'Payroll Register',
        headers: [
          'Employee #',
          'Employee',
          'Branch',
          'Department',
          'Base Pay',
          'Gross Pay',
          'Deductions',
          'Net Pay',
        ],
        groups: [
          { header: 'Employee', fields: ['Employee', 'Employee #', 'Department'] },
          { header: 'Pay', fields: ['Base Pay', 'Gross Pay', 'Deductions'] },
        ],
        rows:
          data?.rows.map((row) => [
            row.employeeNumber,
            row.employeeName,
            orDash(row.branchName),
            orDash(row.departmentName),
            formatMoneyPsw(row.basePayPsw, row.currencyCode),
            formatMoneyPsw(row.grossPayPsw, row.currencyCode),
            formatMoneyPsw(row.totalDeductionsPsw, row.currencyCode),
            formatMoneyPsw(row.netPayPsw, row.currencyCode),
          ]) ?? [],
      },
    ],
    [data],
  );
  return {
    title: 'Payroll Register',
    description: 'Gross-to-net payroll view for the latest run on the selected cycle.',
    generatedAt: data?.generatedAt,
    filters: cycleFilter(context),
    summary: [
      { label: 'Employees', value: count(data?.totals.employees) },
      { label: 'Gross pay', value: formatMoneyPsw(data?.totals.grossPayPsw ?? 0) },
      { label: 'Deductions', value: formatMoneyPsw(data?.totals.totalDeductionsPsw ?? 0) },
      { label: 'Net pay', value: formatMoneyPsw(data?.totals.netPayPsw ?? 0) },
    ],
    sections,
    ...queryState(query),
    emptyMessage: cycleEmpty(
      context,
      'No payroll run data found for the selected cycle.',
      'Select a payroll cycle to load the register.',
    ),
    csvFilename: 'payroll-register-report.csv',
  };
}

export function usePayrollOvertimeReport(context: ReportContext): ReportResult {
  const { applied, access } = context;
  const query = useGetPayrollOvertimeReportQuery(
    { payrollCycleId: applied?.payrollCycleId ?? '' },
    { skip: !access.payrollInputs || !applied?.payrollCycleId },
  );
  const data = query.data;
  const sections = useMemo(
    () => [
      {
        heading: 'Overtime Inputs',
        headers: [
          'Employee',
          'Branch',
          'Department',
          'Minutes',
          'Rate / Hour',
          'Multiplier',
          'Approval',
          'Created',
        ],
        groups: [
          { header: 'Employee', fields: ['Employee', 'Department'] },
          { header: 'Overtime', fields: ['Minutes', 'Rate / Hour', 'Multiplier'] },
        ],
        rows:
          data?.rows.map((row) => [
            orDash(row.employeeName),
            orDash(row.branchName),
            orDash(row.departmentName),
            String(row.overtimeMinutes),
            formatMoneyPsw(row.ratePerHourPsw),
            `${row.multiplierPct}%`,
            approval(row.approvalStatus),
            formatDateTime(row.createdAt),
          ]) ?? [],
      },
    ],
    [data],
  );
  return {
    title: 'Payroll Overtime Report',
    description: 'Approved, pending, and rejected overtime inputs for a cycle.',
    generatedAt: data?.generatedAt,
    filters: cycleFilter(context),
    summary: [
      { label: 'Entries', value: count(data?.totals.rows) },
      { label: 'Overtime minutes', value: count(data?.totals.overtimeMinutes) },
      { label: 'Estimated value', value: formatMoneyPsw(data?.totals.estimatedAmountPsw ?? 0) },
    ],
    sections,
    ...queryState(query),
    emptyMessage: cycleEmpty(
      context,
      'No overtime inputs found for the selected cycle.',
      'Select a payroll cycle to load overtime inputs.',
    ),
    csvFilename: 'payroll-overtime-report.csv',
  };
}

export function usePayrollAdjustmentsReport(context: ReportContext): ReportResult {
  const { applied, access } = context;
  const query = useGetPayrollAdjustmentsReportQuery(
    { payrollCycleId: applied?.payrollCycleId ?? '' },
    { skip: !access.payrollInputs || !applied?.payrollCycleId },
  );
  const data = query.data;
  const sections = useMemo(
    () => [
      {
        heading: 'Manual Adjustments',
        headers: ['Employee', 'Branch', 'Type', 'Code', 'Name', 'Amount', 'Approval', 'Created'],
        groups: [
          { header: 'Employee', fields: ['Employee', 'Branch'] },
          { header: 'Item', fields: ['Name', 'Code', 'Type'] },
        ],
        rows:
          data?.rows.map((row) => [
            orDash(row.employeeName),
            orDash(row.branchName),
            row.itemType === PayrollItemType.DEDUCTION ? 'Deduction' : 'Earning',
            row.code,
            row.name,
            formatMoneyPsw(row.amountPsw),
            approval(row.approvalStatus),
            formatDateTime(row.createdAt),
          ]) ?? [],
      },
    ],
    [data],
  );
  return {
    title: 'Payroll Adjustments Report',
    description: 'Manual earnings and deductions loaded into payroll.',
    generatedAt: data?.generatedAt,
    filters: cycleFilter(context),
    summary: [
      { label: 'Entries', value: count(data?.totals.rows) },
      { label: 'Earnings', value: formatMoneyPsw(data?.totals.earningsPsw ?? 0) },
      { label: 'Deductions', value: formatMoneyPsw(data?.totals.deductionsPsw ?? 0) },
    ],
    sections,
    ...queryState(query),
    emptyMessage: cycleEmpty(
      context,
      'No manual adjustments found for the selected cycle.',
      'Select a payroll cycle to load manual adjustments.',
    ),
    csvFilename: 'payroll-adjustments-report.csv',
  };
}

export function usePayrollJournalReconciliationReport(context: ReportContext): ReportResult {
  const { applied, access } = context;
  const query = useGetPayrollJournalReconciliationReportQuery(
    { payrollCycleId: applied?.payrollCycleId ?? '' },
    { skip: !access.payrollJournalReconciliation || !applied?.payrollCycleId },
  );
  const data = query.data;
  const sections = useMemo(
    () => [
      {
        heading: 'Reconciliation Summary',
        headers: [
          'Payroll Cycle',
          'Payroll Group',
          'Run Status',
          'Journal Batch',
          'Match Gross Pay',
          'Journal Balanced',
        ],
        rows: data
          ? [
              [
                data.payrollCycle.name,
                orDash(data.payrollCycle.payrollGroupName),
                String(data.payrollRun.status),
                data.journalBatch
                  ? data.journalBatch.description || formatDateTime(data.journalBatch.batchDate)
                  : 'Not journalized',
                data.totals.matchedToGrossPay ? 'Yes' : 'No',
                data.totals.journalBalanced ? 'Yes' : 'No',
              ],
            ]
          : [],
      },
      {
        heading: 'Journal Account Summary',
        headers: ['Account Code', 'Account Name', 'Debit', 'Credit'],
        groups: [{ header: 'Account', fields: ['Account Name', 'Account Code'] }],
        rows:
          data?.accountSummary.map((row) => [
            row.accountCode,
            row.accountName,
            formatMoneyPsw(row.debitPsw),
            formatMoneyPsw(row.creditPsw),
          ]) ?? [],
      },
      {
        heading: 'Journal Lines',
        headers: ['Date', 'Account', 'Branch', 'Description', 'Debit', 'Credit'],
        groups: [{ header: 'Entry', fields: ['Account', 'Branch', 'Description'] }],
        rows:
          data?.journalLines.map((row) => [
            formatDateTime(row.entryDate),
            `${row.accountCode} - ${row.accountName}`,
            orDash(row.branchName),
            orDash(row.description),
            formatMoneyPsw(row.debitPsw),
            formatMoneyPsw(row.creditPsw),
          ]) ?? [],
      },
    ],
    [data],
  );
  return {
    title: 'Payroll Journal Reconciliation',
    description:
      'Compares approved payroll totals with the posted accounting journal batch for the selected payroll cycle.',
    generatedAt: data?.generatedAt,
    filters: cycleFilter(context),
    summary: [
      { label: 'Payroll gross pay', value: formatMoneyPsw(data?.totals.payrollGrossPayPsw ?? 0) },
      { label: 'Journal debits', value: formatMoneyPsw(data?.totals.journalDebitPsw ?? 0) },
      {
        label: 'Difference',
        value: formatMoneyPsw(data?.totals.grossVsJournalDebitDifferencePsw ?? 0),
      },
      { label: 'Balanced', value: data?.totals.journalBalanced ? 'Yes' : 'No' },
    ],
    sections,
    ...queryState(query),
    emptyMessage: cycleEmpty(
      context,
      'No payroll journal data found for the selected cycle.',
      'Select a payroll cycle to load the reconciliation report.',
    ),
    csvFilename: 'payroll-journal-reconciliation-report.csv',
  };
}
