import { useMemo } from 'react';
import {
  useGetBranchProfitabilityReportQuery,
  useGetShiftRevenueReportQuery,
  useGetStorageWaiverFinancialReportQuery,
} from '../../../api/reporting.api';
import type { ReportContext, ReportResult } from '../../types/reports-center.types';
import { count, formatDateTime, formatMoneyPsw, orDash } from '../../utils/report-format';
import { branchFilter, dateFilters, queryRange, queryState } from './report-hook-helpers';

export function useShiftRevenueReport(context: ReportContext): ReportResult {
  const { applied, access } = context;
  const query = useGetShiftRevenueReportQuery(
    { branchId: applied?.branchId ?? null, ...queryRange(context) },
    { skip: !access.shiftRevenue || !applied },
  );
  const data = query.data;
  const sections = useMemo(
    () => [
      {
        heading: 'Shift Revenue',
        headers: [
          'Cashier',
          'Branch',
          'Shift Type',
          'Scheduled Start',
          'Status',
          'Transactions',
          'Gross',
          'Net',
          'Tax',
        ],
        groups: [
          { header: 'Cashier', fields: ['Cashier', 'Branch'] },
          { header: 'Shift', fields: ['Shift Type', 'Scheduled Start'] },
          { header: 'Amounts', fields: ['Gross', 'Net', 'Tax'] },
        ],
        rows:
          data?.rows.map((row) => [
            row.cashierName,
            row.branchName,
            orDash(row.shiftTypeName),
            formatDateTime(row.scheduledStartTime),
            row.status,
            String(row.transactionCount),
            formatMoneyPsw(row.grossPsw),
            formatMoneyPsw(row.netPsw),
            formatMoneyPsw(row.taxPsw),
          ]) ?? [],
      },
    ],
    [data],
  );
  return {
    title: 'Shift Revenue Report',
    description: 'Revenue and payment mix by cashier session.',
    generatedAt: data?.generatedAt,
    filters: [branchFilter(context), ...dateFilters(context)],
    summary: [
      { label: 'Sessions', value: count(data?.totals.sessions) },
      { label: 'Transactions', value: count(data?.totals.transactionCount) },
      { label: 'Net revenue', value: formatMoneyPsw(data?.totals.netPsw ?? 0) },
      { label: 'Cash collected', value: formatMoneyPsw(data?.totals.cashPsw ?? 0) },
    ],
    sections,
    ...queryState(query),
    emptyMessage: 'No shift sessions matched the selected filters.',
    csvFilename: 'shift-revenue-report.csv',
  };
}

export function useBranchProfitabilityReport(context: ReportContext): ReportResult {
  const { applied, access } = context;
  const query = useGetBranchProfitabilityReportQuery(
    { branchId: applied?.branchId ?? null, ...queryRange(context) },
    { skip: !access.branchProfitability || !applied },
  );
  const data = query.data;
  const sections = useMemo(
    () => [
      {
        heading: 'Branch Profitability',
        headers: ['Branch', 'Income', 'Expense', 'Net Profit', 'Ledger Lines'],
        rows:
          data?.rows.map((row) => [
            row.branchName,
            formatMoneyPsw(row.incomePsw),
            formatMoneyPsw(row.expensePsw),
            formatMoneyPsw(row.netProfitPsw),
            String(row.lineCount),
          ]) ?? [],
      },
    ],
    [data],
  );
  return {
    title: 'Branch Profitability Report',
    description: 'Income, expense, and net profit by branch from posted journal lines.',
    generatedAt: data?.generatedAt,
    filters: [branchFilter(context), ...dateFilters(context)],
    summary: [
      { label: 'Branches', value: count(data?.totals.branches) },
      { label: 'Income', value: formatMoneyPsw(data?.totals.incomePsw ?? 0) },
      { label: 'Expense', value: formatMoneyPsw(data?.totals.expensePsw ?? 0) },
      { label: 'Net profit', value: formatMoneyPsw(data?.totals.netProfitPsw ?? 0) },
    ],
    sections,
    ...queryState(query),
    emptyMessage: 'No profitability rows matched the selected filters.',
    csvFilename: 'branch-profitability-report.csv',
  };
}

export function useStorageWaiversReport(context: ReportContext): ReportResult {
  const { applied, access } = context;
  const query = useGetStorageWaiverFinancialReportQuery(
    { branchId: applied?.branchId ?? null, ...queryRange(context) },
    { skip: !access.accountingReports || !applied },
  );
  const data = query.data;
  const sections = useMemo(
    () => [
      {
        heading: 'Storage Waiver Entries',
        headers: [
          'Waived At',
          'Booking',
          'Destination',
          'Waived By',
          'Reason',
          'Amount',
          'Journal status',
          'Posted At',
        ],
        groups: [
          { header: 'Waiver', fields: ['Waived At', 'Waived By', 'Reason'] },
          { header: 'Posting', fields: ['Journal status', 'Posted At'] },
        ],
        rows:
          data?.rows.map((row) => [
            formatDateTime(row.waivedAt),
            row.bookingCode,
            orDash(row.destinationBranchName),
            orDash(row.waivedByName),
            row.reason,
            formatMoneyPsw(row.waivedAmountPsw),
            row.accountingJournalEntryId ? 'Posted' : 'Not posted',
            formatDateTime(row.accountingPostedAt),
          ]) ?? [],
      },
    ],
    [data],
  );
  return {
    title: 'Storage Waiver Financial Report',
    description: 'Financially tracked parcel storage waivers, including accounting posting status.',
    generatedAt: data?.generatedAt,
    filters: [branchFilter(context), ...dateFilters(context)],
    summary: [
      { label: 'Waivers', value: count(data?.totals.waivers) },
      { label: 'Total waived', value: formatMoneyPsw(data?.totals.waivedAmountPsw ?? 0) },
      { label: 'Posted count', value: count(data?.totals.postedCount) },
    ],
    sections,
    ...queryState(query),
    emptyMessage: 'No storage waivers matched the selected filters.',
    csvFilename: 'storage-waiver-financial-report.csv',
  };
}
