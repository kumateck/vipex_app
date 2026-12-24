import { useMemo } from 'react';
import { useGetDeliveryPerformanceReportQuery } from '../../../api/reporting.api';
import type { ReportContext, ReportResult } from '../../types/reports-center.types';
import {
  count,
  formatDateTime,
  formatMoneyPsw,
  optionName,
  orDash,
} from '../../utils/report-format';
import { PARCEL_STATUS_LABELS } from '../../utils/report-labels';
import { branchFilter, dateFilters, queryRange, queryState } from './report-hook-helpers';

const parcelStatus = (status: number) => PARCEL_STATUS_LABELS[status] ?? String(status);

export function useDeliveryPerformanceReport(context: ReportContext): ReportResult {
  const { applied, access, options } = context;
  const draft = applied ?? context.draft;
  const loadedContext = { ...context, draft };
  const query = useGetDeliveryPerformanceReportQuery(
    {
      branchId: applied?.branchId ?? null,
      riderUserId: applied?.riderUserId ?? null,
      deliveryCashierUserId: applied?.deliveryCashierUserId ?? null,
      ...queryRange(context),
    },
    { skip: !access.deliveryPerformance || !applied },
  );
  const data = query.currentData;
  const sections = useMemo(
    () => [
      {
        heading: 'Status Summary',
        headers: ['Delivery Status', 'Count'],
        rows: data?.statusSummary.map((row) => [row.status, String(row.count)]) ?? [],
      },
      {
        heading: 'Delivery Detail',
        headers: [
          'Created',
          'Booking',
          'Rider',
          'Delivery cashier',
          'Destination',
          'Receiver',
          'Delivery Status',
          'Parcel Status',
          'Fee',
          'Paid',
          'Delivered At',
        ],
        groups: [
          { header: 'Delivery', fields: ['Rider', 'Delivery cashier', 'Destination', 'Receiver'] },
          { header: 'Status', fields: ['Delivery Status', 'Parcel Status'] },
          { header: 'Amounts', fields: ['Fee', 'Paid'] },
        ],
        rows:
          data?.rows.map((row) => [
            formatDateTime(row.createdAt),
            row.bookingCode,
            orDash(row.riderName),
            orDash(row.deliveryCashierName),
            orDash(row.destinationBranchName),
            orDash(row.receiverName),
            row.deliveryStatus,
            parcelStatus(row.parcelStatus),
            formatMoneyPsw(row.deliveryFeePsw),
            formatMoneyPsw(row.amountPaidPsw),
            formatDateTime(row.deliveredAt),
          ]) ?? [],
      },
    ],
    [data],
  );
  return {
    title: 'Delivery Performance Report',
    description:
      'Delivery workload, outcomes, and fee collections by destination branch, rider and delivery cashier.',
    generatedAt: data?.generatedAt,
    filters: [
      branchFilter(loadedContext, 'Destination branch'),
      {
        label: 'Rider',
        value: optionName(options.riders, draft.riderUserId, 'All riders'),
      },
      {
        label: 'Delivery cashier',
        value: optionName(
          options.deliveryCashiers,
          draft.deliveryCashierUserId,
          'All delivery cashiers',
        ),
      },
      ...dateFilters(loadedContext),
    ],
    summary: [
      { label: 'Deliveries', value: count(data?.totals.deliveries) },
      { label: 'Delivered', value: count(data?.totals.delivered) },
      { label: 'Returned', value: count(data?.totals.returnedToOffice) },
      { label: 'Fees', value: formatMoneyPsw(data?.totals.deliveryFeesPsw ?? 0) },
    ],
    sections,
    ...queryState(query),
    emptyMessage: 'No deliveries matched the selected filters.',
    csvFilename: 'delivery-performance-report.csv',
  };
}
