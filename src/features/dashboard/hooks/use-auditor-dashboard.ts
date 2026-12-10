import { useGetAuditAnalyticsSummaryQuery } from '@/features/audit/api';
import {
  useGetDailyCashConfirmationReportQuery,
  useGetExpenseByCategoryReportQuery,
  useGetToBePaidCollectionsReconciliationReportQuery,
} from '@/features/reporting/api/reporting.api';
import { PermissionKeys } from '@/shared/permissions/constants';
import { combineDashboardQueries, gated, toDateTimeRange } from '../utils/dashboard-queries';
import { formatMoneyPsw } from '../utils/formatters';
import { useDashboardScope } from './use-dashboard-scope';

const toMajor = (psw: number | null | undefined) => Math.round(Number(psw ?? 0) / 100);

/** Auditor dashboard data: audit analytics, cash confirmations, expenses and reconciliation. */
export function useAuditorDashboard() {
  const scope = useDashboardScope();
  const { permissions, skip, from, to, branchId } = scope;
  const canListAudit = permissions.has(PermissionKeys.CanListAuditLogs);
  const canReadAccounting = permissions.has(PermissionKeys.CanReadAccounting);
  const canViewReconciliation = permissions.has(
    PermissionKeys.CanViewReportCashToBePaidCollectionsReconciliation,
  );

  const auditAnalytics = useGetAuditAnalyticsSummaryQuery(toDateTimeRange(from, to), {
    skip: skip || !canListAudit,
  });
  const cashConfirmations = useGetDailyCashConfirmationReportQuery(
    { from, to, branchId, status: null },
    { skip: skip || !canReadAccounting },
  );
  const expenseByCategory = useGetExpenseByCategoryReportQuery(
    { from, to, branchId, status: null },
    { skip: skip || !canReadAccounting },
  );
  const reconciliation = useGetToBePaidCollectionsReconciliationReportQuery(
    { sourceBranchId: null, destinationBranchId: branchId, from, to },
    { skip: skip || !canViewReconciliation },
  );
  const state = combineDashboardQueries([
    auditAnalytics,
    cashConfirmations,
    expenseByCategory,
    reconciliation,
  ]);

  const audit = auditAnalytics.data;
  const cash = cashConfirmations.data?.totals;
  const expenses = expenseByCategory.data?.totals;
  const recon = reconciliation.data?.totals;
  const suspicious = audit?.suspiciousActions ?? 0;
  const deleted = audit?.deletedActions ?? 0;
  const events = audit?.totalEvents ?? 0;

  const metrics = [
    { label: 'Suspicious Actions', value: gated(canListAudit, suspicious) },
    { label: 'Deleted Actions', value: gated(canListAudit, deleted) },
    { label: 'Audit Events', value: gated(canListAudit, events) },
    {
      label: 'Cash Variance (Abs)',
      value: gated(
        canReadAccounting,
        formatMoneyPsw(Math.abs(cash?.shortagePsw ?? 0) + Math.abs(cash?.overagePsw ?? 0)),
      ),
    },
    {
      label: 'Expense Posted',
      value: gated(canReadAccounting, formatMoneyPsw(expenses?.postedPsw)),
    },
    {
      label: 'Reconciliation Variance',
      value: gated(canViewReconciliation, formatMoneyPsw(recon?.variancePsw)),
    },
  ];

  const auditSignalData = [
    { label: 'Suspicious', value: suspicious },
    { label: 'Deleted', value: deleted },
    { label: 'Events', value: events },
  ];
  const financialRiskMixData = [
    { label: 'Shortage', value: toMajor(cash?.shortagePsw) },
    { label: 'Overage', value: toMajor(cash?.overagePsw) },
    { label: 'Reconciliation Variance', value: toMajor(recon?.variancePsw) },
  ];
  const exceptionRows = [
    { label: 'Cash shortage', value: gated(canReadAccounting, formatMoneyPsw(cash?.shortagePsw)) },
    { label: 'Cash overage', value: gated(canReadAccounting, formatMoneyPsw(cash?.overagePsw)) },
    { label: 'Expense requests', value: gated(canReadAccounting, expenses?.requests ?? 0) },
    {
      label: 'Expense approved',
      value: gated(canReadAccounting, formatMoneyPsw(expenses?.approvedPsw)),
    },
    {
      label: 'To-be-paid variance lines',
      value: gated(canViewReconciliation, recon?.parcels ?? 0),
    },
  ];
  const highRiskEvents = (audit?.recentHighRiskEvents ?? []).map((row) => ({
    id: row.id,
    title: row.action,
    message: row.message,
    createdAt: row.createdAt,
  }));

  return {
    scope,
    ...state,
    metrics,
    auditSignalData,
    financialRiskMixData,
    exceptionRows,
    highRiskEvents,
  };
}
