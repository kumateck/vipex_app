import { useMemo } from 'react';
import {
  useGetDailyCashConfirmationReportQuery,
  useGetDailyCashierSalesReportQuery,
  useGetShiftRevenueReportQuery,
  useGetToBePaidOutstandingReportQuery,
} from '@/features/reporting/api/reporting.api';
import { PermissionKeys } from '@/shared/permissions/constants';
import { combineDashboardQueries, gated } from '../utils/dashboard-queries';
import { formatMoneyPsw } from '../utils/formatters';
import { useDashboardScope } from './use-dashboard-scope';

const normalizeStatus = (value?: string | null) => (value ?? '').trim().toLowerCase();
const toMajor = (psw: number | null | undefined) => Number(psw ?? 0) / 100;

/** Cashier dashboard data: own daily sales, shift sessions, cash confirmations, to-be-paid. */
export function useCashierDashboard() {
  const scope = useDashboardScope();
  const { user, permissions, skip, from, to, branchId, locationId } = scope;
  const canViewSales = permissions.has(PermissionKeys.CanViewReportCashierRevenue);
  const canViewCash = permissions.has(PermissionKeys.CanReadAccounting);
  const canViewOutstanding = permissions.has(PermissionKeys.CanViewReportCashToBePaidOutstanding);

  const dailySales = useGetDailyCashierSalesReportQuery(
    { date: from, branchId, locationId, cashierUserId: user?.id ?? null, cashierType: null },
    { skip: skip || !canViewSales },
  );
  const shiftRevenue = useGetShiftRevenueReportQuery(
    { from, to, branchId, locationId, shiftSessionId: null },
    { skip: skip || !canViewSales },
  );
  const cashConfirmations = useGetDailyCashConfirmationReportQuery(
    { from, to, branchId, status: null },
    { skip: skip || !canViewCash },
  );
  const outstanding = useGetToBePaidOutstandingReportQuery(
    { sourceBranchId: branchId, destinationBranchId: null, from, to },
    { skip: skip || !canViewOutstanding },
  );
  const state = combineDashboardQueries([dailySales, shiftRevenue, cashConfirmations, outstanding]);

  const shiftRows = shiftRevenue.data?.rows;
  const shifts = useMemo(() => {
    const rows = shiftRows ?? [];
    const open = rows.filter((row) => normalizeStatus(row.status).includes('open')).length;
    const closed = rows.filter((row) => normalizeStatus(row.status).includes('closed')).length;
    return { open, closed, total: rows.length };
  }, [shiftRows]);

  const sales = dailySales.data;
  const mix = sales?.paymentModeTotals;
  const cash = cashConfirmations.data?.totals;
  const owed = outstanding.data?.totals;

  const metrics = [
    {
      label: 'Collections (Gross)',
      value: gated(canViewSales, formatMoneyPsw(sales?.totals.grossPsw)),
    },
    {
      label: 'Collections (Net)',
      value: gated(canViewSales, formatMoneyPsw(sales?.totals.netPsw)),
    },
    { label: 'Transactions', value: gated(canViewSales, sales?.totals.transactions ?? 0) },
    {
      label: 'To-Be-Paid Outstanding',
      value: gated(canViewOutstanding, formatMoneyPsw(owed?.outstandingPsw)),
    },
  ];
  const paymentModes = [
    { label: 'Cash', psw: mix?.cashPsw },
    { label: 'MTN', psw: mix?.mtnPsw },
    { label: 'Telecel', psw: mix?.telecelPsw },
    { label: 'AirtelTigo', psw: mix?.airtelPsw },
    { label: 'Credit', psw: mix?.creditPsw },
  ];
  const paymentMixData = paymentModes.map((mode) => ({
    label: mode.label,
    value: toMajor(mode.psw),
  }));
  const paymentMixRows = paymentModes.map((mode) => ({
    label: mode.label,
    value: gated(canViewSales, formatMoneyPsw(mode.psw)),
  }));
  const shiftData = [
    { label: 'Open', value: shifts.open },
    { label: 'Closed', value: shifts.closed },
    { label: 'Total', value: shifts.total },
  ];
  const statusRows = [
    { label: 'Open sessions', value: gated(canViewSales, shifts.open) },
    { label: 'Closed sessions', value: gated(canViewSales, shifts.closed) },
    { label: 'Total sessions', value: gated(canViewSales, shifts.total) },
    { label: 'Cash shortage', value: gated(canViewCash, formatMoneyPsw(cash?.shortagePsw)) },
    { label: 'Cash overage', value: gated(canViewCash, formatMoneyPsw(cash?.overagePsw)) },
    { label: 'Outstanding parcels', value: gated(canViewOutstanding, owed?.parcels ?? 0) },
  ];

  return { scope, ...state, metrics, paymentMixData, paymentMixRows, shiftData, statusRows };
}
