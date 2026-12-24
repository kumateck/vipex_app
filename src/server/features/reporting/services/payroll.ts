import { NotFound } from '@/server/utils/http-error';
import {
  findLatestPayrollRunRepo,
  getPayrollCycleWithGroupRepo,
  listPayrollRunEmployeeSummariesRepo,
} from '../../payroll/repository';
import {
  getJournalBatchReportMetaRepo,
  listJournalLinesForBatchDetailedRepo,
  listPayrollAdjustmentReportRowsRepo,
  listPayrollOvertimeReportRowsRepo,
  listPayrollRegisterRowsRepo,
} from '../repository';

export async function getPayrollJournalReconciliationReportSvc(input: {
  companyId: string;
  payrollCycleId: string;
}) {
  const cycle = await getPayrollCycleWithGroupRepo(input.payrollCycleId);
  if (!cycle || cycle.companyId !== input.companyId) {
    throw NotFound('Payroll cycle not found');
  }

  const run = await findLatestPayrollRunRepo(input.payrollCycleId);
  if (!run) {
    throw NotFound('Payroll run not found');
  }

  const payrollRows = await listPayrollRunEmployeeSummariesRepo(run.id);
  const payrollTotals = {
    employees: payrollRows.length,
    grossPayPsw: payrollRows.reduce((sum, row) => sum + Number(row.grossPayPsw ?? 0), 0),
    totalDeductionsPsw: payrollRows.reduce(
      (sum, row) => sum + Number(row.totalDeductionsPsw ?? 0),
      0,
    ),
    netPayPsw: payrollRows.reduce((sum, row) => sum + Number(row.netPayPsw ?? 0), 0),
  };

  const journalBatch = run.journalBatchId
    ? await getJournalBatchReportMetaRepo(run.journalBatchId)
    : null;
  const journalLines = run.journalBatchId
    ? await listJournalLinesForBatchDetailedRepo(run.journalBatchId)
    : [];

  const journalTotals = {
    lines: journalLines.length,
    debitPsw: journalLines.reduce((sum, row) => sum + Number(row.debitPsw ?? 0), 0),
    creditPsw: journalLines.reduce((sum, row) => sum + Number(row.creditPsw ?? 0), 0),
  };

  const accountSummaryMap = new Map<
    string,
    {
      accountCode: string;
      accountName: string;
      debitPsw: number;
      creditPsw: number;
    }
  >();

  for (const line of journalLines) {
    const current = accountSummaryMap.get(line.accountId) ?? {
      accountCode: line.accountCode,
      accountName: line.accountName,
      debitPsw: 0,
      creditPsw: 0,
    };
    current.debitPsw += Number(line.debitPsw ?? 0);
    current.creditPsw += Number(line.creditPsw ?? 0);
    accountSummaryMap.set(line.accountId, current);
  }

  const accountSummary = [...accountSummaryMap.values()].sort((a, b) =>
    a.accountCode.localeCompare(b.accountCode),
  );

  return {
    filters: input,
    generatedAt: new Date().toISOString(),
    payrollCycle: {
      id: cycle.id,
      name: cycle.name,
      payrollGroupName: cycle.payrollGroupName,
      periodStart: cycle.periodStart?.toISOString() ?? null,
      periodEnd: cycle.periodEnd?.toISOString() ?? null,
      paymentDate: cycle.paymentDate?.toISOString() ?? null,
      status: cycle.status,
      currencyCode: cycle.currencyCode,
    },
    payrollRun: {
      id: run.id,
      status: run.status,
      approvedBy: run.approvedBy ?? null,
      approvedAt: run.approvedAt?.toISOString() ?? null,
      journalBatchId: run.journalBatchId ?? null,
    },
    journalBatch: journalBatch
      ? {
          id: journalBatch.id,
          sourceType: journalBatch.sourceType,
          sourceId: journalBatch.sourceId ?? null,
          batchDate: journalBatch.batchDate.toISOString(),
          description: journalBatch.description ?? null,
          postedAt: journalBatch.postedAt?.toISOString() ?? null,
          postedBy: journalBatch.postedBy ?? null,
          postedByName: journalBatch.postedByName ?? null,
        }
      : null,
    totals: {
      payrollEmployees: payrollTotals.employees,
      payrollGrossPayPsw: payrollTotals.grossPayPsw,
      payrollDeductionsPsw: payrollTotals.totalDeductionsPsw,
      payrollNetPayPsw: payrollTotals.netPayPsw,
      journalLines: journalTotals.lines,
      journalDebitPsw: journalTotals.debitPsw,
      journalCreditPsw: journalTotals.creditPsw,
      grossVsJournalDebitDifferencePsw: payrollTotals.grossPayPsw - journalTotals.debitPsw,
      journalBalanced: journalTotals.debitPsw === journalTotals.creditPsw,
      matchedToGrossPay: payrollTotals.grossPayPsw === journalTotals.debitPsw,
    },
    accountSummary,
    journalLines: journalLines.map((row) => ({
      ...row,
      entryDate: row.entryDate.toISOString(),
    })),
  };
}

export async function getPayrollRegisterReportSvc(input: {
  companyId: string;
  payrollCycleId: string;
}) {
  const payrollCycle = await getPayrollCycleWithGroupRepo(input.payrollCycleId);
  if (!payrollCycle || payrollCycle.companyId !== input.companyId) {
    throw NotFound('Payroll cycle not found');
  }

  const latestRun = await findLatestPayrollRunRepo(input.payrollCycleId);
  if (!latestRun) {
    throw NotFound('No payroll run found for the selected cycle');
  }

  const rows = await listPayrollRegisterRowsRepo({ payrollRunId: latestRun.id });

  return {
    filters: input,
    generatedAt: new Date().toISOString(),
    payrollCycle: {
      id: payrollCycle.id,
      name: payrollCycle.name,
      periodStart: payrollCycle.periodStart?.toISOString() ?? null,
      periodEnd: payrollCycle.periodEnd?.toISOString() ?? null,
      paymentDate: payrollCycle.paymentDate?.toISOString() ?? null,
      status: payrollCycle.status,
    },
    payrollRun: {
      id: latestRun.id,
      status: latestRun.status,
      approvedAt: latestRun.approvedAt?.toISOString() ?? null,
      createdAt: null,
    },
    totals: {
      employees: rows.length,
      basePayPsw: rows.reduce((sum, row) => sum + Number(row.basePayPsw ?? 0), 0),
      grossPayPsw: rows.reduce((sum, row) => sum + Number(row.grossPayPsw ?? 0), 0),
      totalDeductionsPsw: rows.reduce((sum, row) => sum + Number(row.totalDeductionsPsw ?? 0), 0),
      netPayPsw: rows.reduce((sum, row) => sum + Number(row.netPayPsw ?? 0), 0),
    },
    rows,
  };
}

export async function getPayrollOvertimeReportSvc(input: {
  companyId: string;
  payrollCycleId: string;
}) {
  const payrollCycle = await getPayrollCycleWithGroupRepo(input.payrollCycleId);
  if (!payrollCycle || payrollCycle.companyId !== input.companyId) {
    throw NotFound('Payroll cycle not found');
  }

  const rows = await listPayrollOvertimeReportRowsRepo(input);
  const totalAmountPsw = rows.reduce((sum, row) => {
    const hours = Number(row.overtimeMinutes ?? 0) / 60;
    const multiplier = Number(row.multiplierPct ?? 100) / 100;
    return sum + Math.round(hours * Number(row.ratePerHourPsw ?? 0) * multiplier);
  }, 0);

  return {
    filters: input,
    generatedAt: new Date().toISOString(),
    payrollCycle: {
      id: payrollCycle.id,
      name: payrollCycle.name,
      periodStart: payrollCycle.periodStart?.toISOString() ?? null,
      periodEnd: payrollCycle.periodEnd?.toISOString() ?? null,
      paymentDate: payrollCycle.paymentDate?.toISOString() ?? null,
      status: payrollCycle.status,
    },
    totals: {
      rows: rows.length,
      overtimeMinutes: rows.reduce((sum, row) => sum + Number(row.overtimeMinutes ?? 0), 0),
      estimatedAmountPsw: totalAmountPsw,
    },
    rows: rows.map((row) => ({
      ...row,
      approvedAt: row.approvedAt?.toISOString() ?? null,
      createdAt: row.createdAt?.toISOString() ?? null,
    })),
  };
}

export async function getPayrollAdjustmentsReportSvc(input: {
  companyId: string;
  payrollCycleId: string;
}) {
  const payrollCycle = await getPayrollCycleWithGroupRepo(input.payrollCycleId);
  if (!payrollCycle || payrollCycle.companyId !== input.companyId) {
    throw NotFound('Payroll cycle not found');
  }

  const rows = await listPayrollAdjustmentReportRowsRepo(input);

  return {
    filters: input,
    generatedAt: new Date().toISOString(),
    payrollCycle: {
      id: payrollCycle.id,
      name: payrollCycle.name,
      periodStart: payrollCycle.periodStart?.toISOString() ?? null,
      periodEnd: payrollCycle.periodEnd?.toISOString() ?? null,
      paymentDate: payrollCycle.paymentDate?.toISOString() ?? null,
      status: payrollCycle.status,
    },
    totals: {
      rows: rows.length,
      earningsPsw: rows
        .filter((row) => row.itemType === 0)
        .reduce((sum, row) => sum + Number(row.amountPsw ?? 0), 0),
      deductionsPsw: rows
        .filter((row) => row.itemType === 1)
        .reduce((sum, row) => sum + Number(row.amountPsw ?? 0), 0),
    },
    rows: rows.map((row) => ({
      ...row,
      approvedAt: row.approvedAt?.toISOString() ?? null,
      createdAt: row.createdAt?.toISOString() ?? null,
    })),
  };
}
