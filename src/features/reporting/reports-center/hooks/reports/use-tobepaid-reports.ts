import { useMemo } from 'react';
import {
  useGetToBePaidCollectionsReconciliationReportQuery,
  useGetToBePaidOutstandingReportQuery,
} from '../../../api/reporting.api';
import type { ReportContext, ReportResult } from '../../types/reports-center.types';
import { count, formatMoneyPsw, optionName, orDash } from '../../utils/report-format';
import { PARCEL_STATUS_LABELS } from '../../utils/report-labels';
import { branchFilter, dateFilters, queryRange, queryState } from './report-hook-helpers';

const ROUTE_GROUP = { header: 'Route', fields: ['Source', 'Destination'] };

function routeFilters(context: ReportContext) {
  return [
    branchFilter(context, 'Source branch'),
    {
      label: 'Destination branch',
      value: optionName(
        context.options.branches,
        context.draft.destinationBranchId,
        'All branches',
      ),
    },
    ...dateFilters(context),
  ];
}

function routeArgs(context: ReportContext) {
  return {
    sourceBranchId: context.applied?.branchId ?? null,
    destinationBranchId: context.applied?.destinationBranchId ?? null,
    ...queryRange(context),
  };
}

export function useToBePaidOutstandingReport(context: ReportContext): ReportResult {
  const query = useGetToBePaidOutstandingReportQuery(routeArgs(context), {
    skip: !context.access.toBePaidOutstanding || !context.applied,
  });
  const data = query.data;
  const sections = useMemo(
    () => [
      {
        heading: 'Outstanding Parcels',
        headers: [
          'Booking',
          'Status',
          'Source',
          'Destination',
          'Receiver',
          'Planned',
          'Paid',
          'Outstanding',
        ],
        groups: [ROUTE_GROUP, { header: 'Amounts', fields: ['Planned', 'Paid'] }],
        rows:
          data?.rows.map((row) => [
            row.bookingCode,
            PARCEL_STATUS_LABELS[row.status] ?? String(row.status),
            orDash(row.sourceBranchName),
            orDash(row.destinationBranchName),
            orDash(row.receiverName),
            formatMoneyPsw(row.plannedToBePaidPsw),
            formatMoneyPsw(row.paidPrincipalPsw),
            formatMoneyPsw(row.outstandingPsw),
          ]) ?? [],
      },
    ],
    [data],
  );
  return {
    title: 'To-Be-Paid Outstanding Report',
    description: 'Parcels with receiver principal still outstanding after recorded payments.',
    generatedAt: data?.generatedAt,
    filters: routeFilters(context),
    summary: [
      { label: 'Parcels', value: count(data?.totals.parcels) },
      { label: 'Outstanding', value: formatMoneyPsw(data?.totals.outstandingPsw ?? 0) },
      { label: 'Planned to be paid', value: formatMoneyPsw(data?.totals.plannedToBePaidPsw ?? 0) },
      { label: 'Paid principal', value: formatMoneyPsw(data?.totals.paidPrincipalPsw ?? 0) },
    ],
    sections,
    ...queryState(query),
    emptyMessage: 'No outstanding to-be-paid parcels matched the selected filters.',
    csvFilename: 'tobepaid-outstanding-report.csv',
  };
}

export function useToBePaidCollectionsReconciliationReport(context: ReportContext): ReportResult {
  // The original page gated this query on the outstanding-report permission; kept as is.
  const query = useGetToBePaidCollectionsReconciliationReportQuery(routeArgs(context), {
    skip: !context.access.toBePaidOutstanding || !context.applied,
  });
  const data = query.data;
  const sections = useMemo(
    () => [
      {
        heading: 'Reconciliation Detail',
        headers: [
          'Booking',
          'Status',
          'Source',
          'Destination',
          'Receiver',
          'Planned',
          'Collected',
          'Credited',
          'Recognized',
          'Outstanding',
          'Variance',
        ],
        groups: [
          ROUTE_GROUP,
          { header: 'Amounts', fields: ['Planned', 'Collected', 'Credited', 'Recognized'] },
        ],
        rows:
          data?.rows.map((row) => [
            row.bookingCode,
            PARCEL_STATUS_LABELS[row.status] ?? String(row.status),
            orDash(row.sourceBranchName),
            orDash(row.destinationBranchName),
            orDash(row.receiverName),
            formatMoneyPsw(row.plannedToBePaidPsw),
            formatMoneyPsw(row.collectedPrincipalPsw),
            formatMoneyPsw(row.creditedPrincipalPsw),
            formatMoneyPsw(row.recognizedPrincipalPsw),
            formatMoneyPsw(row.outstandingPsw),
            formatMoneyPsw(row.variancePsw),
          ]) ?? [],
      },
    ],
    [data],
  );
  return {
    title: 'To-Be-Paid Collections Reconciliation Report',
    description:
      'Reconciles planned to-be-paid principal against collected cash and credit-posted principal.',
    generatedAt: data?.generatedAt,
    filters: routeFilters(context),
    summary: [
      { label: 'Parcels', value: count(data?.totals.parcels) },
      { label: 'Planned', value: formatMoneyPsw(data?.totals.plannedToBePaidPsw ?? 0) },
      { label: 'Collected', value: formatMoneyPsw(data?.totals.collectedPrincipalPsw ?? 0) },
      { label: 'Credited', value: formatMoneyPsw(data?.totals.creditedPrincipalPsw ?? 0) },
    ],
    sections,
    ...queryState(query),
    emptyMessage: 'No to-be-paid parcels matched the selected reconciliation filters.',
    csvFilename: 'tobepaid-collections-reconciliation-report.csv',
  };
}
