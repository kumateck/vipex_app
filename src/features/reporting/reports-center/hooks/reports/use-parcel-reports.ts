import { useMemo } from 'react';
import {
  useGetParcelStatusSummaryReportQuery,
  useGetStickerPrintUsageReportQuery,
} from '../../../api/reporting.api';
import type { ReportContext, ReportResult } from '../../types/reports-center.types';
import { count, formatDateTime, formatMoneyPsw, orDash } from '../../utils/report-format';
import { PARCEL_STATUS_LABELS } from '../../utils/report-labels';
import { branchFilter, dateFilters, queryRange, queryState } from './report-hook-helpers';

const parcelStatus = (status: number) => PARCEL_STATUS_LABELS[status] ?? String(status);

export function useParcelStatusReport(context: ReportContext): ReportResult {
  const { applied, access } = context;
  const query = useGetParcelStatusSummaryReportQuery(
    { branchId: applied?.branchId ?? null, ...queryRange(context) },
    { skip: !access.parcelStatusSummary || !applied },
  );
  const data = query.data;
  const sections = useMemo(
    () => [
      {
        heading: 'Status Breakdown',
        headers: ['Status', 'Count'],
        rows: data?.summary.map((row) => [parcelStatus(row.status), String(row.count)]) ?? [],
      },
      {
        heading: 'Parcel Detail',
        headers: ['Booking', 'Status', 'Source', 'Destination', 'Sender', 'Receiver', 'Created'],
        groups: [
          { header: 'Route', fields: ['Source', 'Destination'] },
          { header: 'Customer', fields: ['Receiver', 'Sender'] },
        ],
        rows:
          data?.rows.map((row) => [
            row.bookingCode,
            parcelStatus(row.status),
            orDash(row.sourceBranchName),
            orDash(row.destinationBranchName),
            orDash(row.senderName),
            orDash(row.receiverName),
            formatDateTime(row.createdAt),
          ]) ?? [],
      },
    ],
    [data],
  );
  return {
    title: 'Parcel Status Summary',
    description: 'Parcel detail and status distribution across the selected range.',
    generatedAt: data?.generatedAt,
    filters: [branchFilter(context), ...dateFilters(context)],
    summary: [
      { label: 'Parcels', value: count(data?.totals.parcels) },
      { label: 'Charge total', value: formatMoneyPsw(data?.totals.chargePsw ?? 0) },
      { label: 'To be paid total', value: formatMoneyPsw(data?.totals.toBePaidPsw ?? 0) },
    ],
    sections,
    ...queryState(query),
    emptyMessage: 'No parcels matched the selected filters.',
    csvFilename: 'parcel-status-summary-report.csv',
  };
}

export function useStickerPrintUsageReport(context: ReportContext): ReportResult {
  const { applied, access } = context;
  const query = useGetStickerPrintUsageReportQuery(
    { branchId: applied?.branchId ?? null, ...queryRange(context) },
    { skip: !access.stickerPrintUsage || !applied },
  );
  const data = query.data;
  const sections = useMemo(
    () => [
      {
        heading: 'Daily Totals',
        headers: ['Day', 'Prints', 'Stickers'],
        rows: data?.byDay.map((row) => [row.day, String(row.prints), String(row.stickers)]) ?? [],
      },
      {
        heading: 'By Branch',
        headers: ['Branch', 'Prints', 'Stickers'],
        rows:
          data?.byBranch.map((row) => [
            row.branchName ?? 'Unassigned',
            String(row.prints),
            String(row.stickers),
          ]) ?? [],
      },
      {
        heading: 'Print Detail',
        headers: ['Booking', 'Tracking', 'Branch', 'Copies', 'Printed by', 'Printed at'],
        groups: [
          { header: 'Parcel', fields: ['Booking', 'Tracking'] },
          { header: 'Printed', fields: ['Printed at', 'Printed by'] },
        ],
        rows:
          data?.rows.map((row) => [
            row.bookingCode,
            row.trackingCode,
            orDash(row.branchName),
            String(row.copies),
            orDash(row.printedByName),
            formatDateTime(row.printedAt),
          ]) ?? [],
      },
    ],
    [data],
  );
  return {
    title: 'Sticker Print Usage',
    description: 'Sticker labels printed per day, so branches can plan sticker roll/stock orders.',
    generatedAt: data?.generatedAt,
    filters: [branchFilter(context), ...dateFilters(context)],
    summary: [
      { label: 'Prints', value: count(data?.totals.prints) },
      { label: 'Stickers', value: count(data?.totals.stickers) },
    ],
    sections,
    ...queryState(query),
    emptyMessage: 'No sticker prints matched the selected filters.',
    csvFilename: 'sticker-print-usage-report.csv',
  };
}
