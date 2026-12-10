import { useMemo } from 'react';
import {
  useGetDailyCashConfirmationReportQuery,
  useGetExpenseByCategoryReportQuery,
} from '../../../api/reporting.api';
import type { ReportContext, ReportResult } from '../../types/reports-center.types';
import {
  count,
  formatDate,
  formatDateTime,
  formatMoneyPsw,
  orDash,
  statusName,
} from '../../utils/report-format';
import {
  CASH_CONFIRMATION_STATUS_LABELS,
  EXPENSE_FUNDING_SOURCE_LABELS,
  EXPENSE_REQUEST_STATUS_LABELS,
} from '../../utils/report-labels';
import { branchFilter, dateFilters, queryRange, queryState } from './report-hook-helpers';

export function useDailyCashConfirmationsReport(context: ReportContext): ReportResult {
  const { applied, draft, access } = context;
  const query = useGetDailyCashConfirmationReportQuery(
    {
      branchId: applied?.branchId ?? null,
      ...queryRange(context),
      status: applied?.cashConfirmationStatus ?? null,
    },
    { skip: !access.accountingReports || !applied },
  );
  const data = query.data;
  const sections = useMemo(
    () => [
      {
        heading: 'Daily Cash Confirmations',
        headers: [
          'Date',
          'Branch',
          'Location',
          'Cashier',
          'Accountant',
          'Expected',
          'Counted',
          'Shortage',
          'Overage',
          'Status',
        ],
        groups: [
          { header: 'Place', fields: ['Branch', 'Location'] },
          { header: 'Staff', fields: ['Cashier', 'Accountant'] },
          { header: 'Amounts', fields: ['Expected', 'Counted', 'Shortage', 'Overage'] },
        ],
        rows:
          data?.rows.map((row) => [
            formatDate(row.confirmationDate),
            orDash(row.branchName),
            orDash(row.locationName),
            orDash(row.cashierName),
            orDash(row.accountantName),
            formatMoneyPsw(row.expectedCashPsw),
            formatMoneyPsw(row.countedCashPsw),
            formatMoneyPsw(row.shortagePsw),
            formatMoneyPsw(row.overagePsw),
            CASH_CONFIRMATION_STATUS_LABELS[row.status] ?? String(row.status),
          ]) ?? [],
      },
    ],
    [data],
  );
  return {
    title: 'Daily Cash Confirmation Report',
    description: 'Counted cash, expected cash, and variance by daily confirmation entry.',
    generatedAt: data?.generatedAt,
    filters: [
      branchFilter(context),
      {
        label: 'Status',
        value: statusName(
          CASH_CONFIRMATION_STATUS_LABELS,
          draft.cashConfirmationStatus,
          'All statuses',
        ),
      },
      ...dateFilters(context),
    ],
    summary: [
      { label: 'Confirmations', value: count(data?.totals.confirmations) },
      { label: 'Expected cash', value: formatMoneyPsw(data?.totals.expectedCashPsw ?? 0) },
      { label: 'Counted cash', value: formatMoneyPsw(data?.totals.countedCashPsw ?? 0) },
      { label: 'Shortage', value: formatMoneyPsw(data?.totals.shortagePsw ?? 0) },
    ],
    sections,
    ...queryState(query),
    emptyMessage: 'No daily cash confirmations matched the selected filters.',
    csvFilename: 'daily-cash-confirmations-report.csv',
  };
}

export function useExpenseByCategoryReport(context: ReportContext): ReportResult {
  const { applied, draft, access } = context;
  const query = useGetExpenseByCategoryReportQuery(
    {
      branchId: applied?.branchId ?? null,
      ...queryRange(context),
      status: applied?.expenseRequestStatus ?? null,
    },
    { skip: !access.accountingReports || !applied },
  );
  const data = query.data;
  const sections = useMemo(
    () => [
      {
        heading: 'Category Summary',
        headers: [
          'Code',
          'Category',
          'Ledger Account',
          'Requests',
          'Total',
          'Approved',
          'Paid',
          'Posted',
        ],
        groups: [
          { header: 'Category', fields: ['Category', 'Code', 'Ledger Account'] },
          { header: 'Amounts', fields: ['Approved', 'Paid', 'Posted'] },
        ],
        rows:
          data?.summaryRows.map((row) => [
            row.expenseCategoryCode,
            row.expenseCategoryName,
            orDash(row.accountName),
            String(row.requests),
            formatMoneyPsw(row.totalAmountPsw),
            formatMoneyPsw(row.approvedPsw),
            formatMoneyPsw(row.paidPsw),
            formatMoneyPsw(row.postedPsw),
          ]) ?? [],
      },
      {
        heading: 'Expense Detail',
        headers: [
          'Created',
          'Branch',
          'Category',
          'Purpose',
          'Funding Source',
          'Amount',
          'Status',
          'Requested By',
        ],
        groups: [
          { header: 'Requested', fields: ['Created', 'Requested By', 'Branch'] },
          { header: 'Expense', fields: ['Category', 'Purpose', 'Funding Source'] },
        ],
        rows:
          data?.detailRows.map((row) => [
            formatDateTime(row.createdAt),
            orDash(row.branchName),
            row.expenseCategoryName,
            row.purpose,
            EXPENSE_FUNDING_SOURCE_LABELS[row.fundingSource] ?? String(row.fundingSource),
            formatMoneyPsw(row.amountPsw),
            EXPENSE_REQUEST_STATUS_LABELS[row.status] ?? String(row.status),
            orDash(row.requestedByName),
          ]) ?? [],
      },
    ],
    [data],
  );
  return {
    title: 'Expense by Category Report',
    description: 'Expense requests grouped by category, with detailed request lines.',
    generatedAt: data?.generatedAt,
    filters: [
      branchFilter(context),
      {
        label: 'Status',
        value: statusName(
          EXPENSE_REQUEST_STATUS_LABELS,
          draft.expenseRequestStatus,
          'All statuses',
        ),
      },
      ...dateFilters(context),
    ],
    summary: [
      { label: 'Categories', value: count(data?.totals.categories) },
      { label: 'Requests', value: count(data?.totals.requests) },
      { label: 'Total amount', value: formatMoneyPsw(data?.totals.totalAmountPsw ?? 0) },
      { label: 'Posted', value: formatMoneyPsw(data?.totals.postedPsw ?? 0) },
    ],
    sections,
    ...queryState(query),
    emptyMessage: 'No expense requests matched the selected filters.',
    csvFilename: 'expense-by-category-report.csv',
  };
}
