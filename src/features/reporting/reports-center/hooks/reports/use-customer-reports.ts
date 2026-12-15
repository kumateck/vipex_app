import { useMemo } from 'react';
import { useGetCustomerStatementQuery } from '@/features/customers/api';
import {
  useGetCreditExposureReportQuery,
  useGetCustomerCreditAgingDetailReportQuery,
} from '../../../api/reporting.api';
import type { ReportContext, ReportResult } from '../../types/reports-center.types';
import {
  count,
  formatDate,
  formatDateTime,
  formatMoneyPsw,
  optionName,
  orDash,
  statusName,
  toDateTimeRange,
} from '../../utils/report-format';
import { CREDIT_AGING_BUCKET_LABELS } from '../../utils/report-labels';
import { dateFilters, queryRange, queryState } from './report-hook-helpers';

function creditReference(row: { referenceLabel?: string | null; notes?: string | null }) {
  return row.referenceLabel || row.notes || '-';
}

function bucketFilter({ draft }: ReportContext) {
  return {
    label: 'Aging bucket',
    value: statusName(CREDIT_AGING_BUCKET_LABELS, draft.creditAgingBucket, 'All buckets'),
  };
}

export function useCustomerStatementReport(context: ReportContext): ReportResult {
  const { applied, draft, access, options } = context;
  const range = queryRange(context);
  const query = useGetCustomerStatementQuery(
    { customerId: applied?.customerId ?? '', ...toDateTimeRange(range.from, range.to) },
    { skip: !access.customers || !applied?.customerId },
  );
  const data = query.data;
  const sections = useMemo(
    () => [
      {
        heading: 'Statement Lines',
        headers: ['Timestamp', 'Type', 'Direction', 'Booking', 'Notes', 'Amount'],
        groups: [{ header: 'Entry', fields: ['Type', 'Direction', 'Notes'] }],
        rows:
          data?.rows.map((row) => [
            formatDateTime(row.timestamp),
            row.entryType,
            row.direction,
            orDash(row.bookingCode),
            row.notes,
            row.amountPsw === null ? '-' : formatMoneyPsw(row.amountPsw),
          ]) ?? [],
      },
    ],
    [data],
  );
  return {
    title: 'Customer Statement',
    description: 'Unified customer ledger for parcels, payments, and credit entries.',
    generatedAt: new Date().toISOString(),
    filters: [
      {
        label: 'Customer',
        value: optionName(options.customers, draft.customerId, 'Select a customer'),
      },
      ...dateFilters(context),
    ],
    summary: [
      {
        label: 'Closing balance',
        value: formatMoneyPsw(data?.summary.closingCreditBalancePsw ?? 0),
      },
      { label: 'Rows', value: count(data?.rows?.length) },
    ],
    sections,
    ...queryState(query),
    emptyMessage: draft.customerId
      ? 'No statement rows found for the selected customer and date range.'
      : 'Select a customer to load the statement.',
    csvFilename: 'customer-statement-report.csv',
  };
}

export function useCreditExposureReport(context: ReportContext): ReportResult {
  const { applied, access } = context;
  const query = useGetCreditExposureReportQuery(
    { agingBucket: applied?.creditAgingBucket ?? null },
    { skip: !access.creditExposure || !applied },
  );
  const data = query.data;
  const sections = useMemo(
    () => [
      {
        heading: 'Customer Credit Exposure',
        headers: [
          'Customer',
          'Telephone',
          'Credit Limit',
          'Outstanding',
          'Current',
          '1-30',
          '31-60',
          '61-90',
          '91+',
        ],
        groups: [
          { header: 'Customer', fields: ['Customer', 'Telephone', 'Credit Limit'] },
          { header: 'Aging', fields: ['Current', '1-30', '31-60', '61-90', '91+'] },
        ],
        rows:
          data?.rows.map((row) => [
            row.customerName,
            orDash(row.telephone),
            formatMoneyPsw(row.creditLimitPsw),
            formatMoneyPsw(row.outstandingPsw),
            formatMoneyPsw(row.bucketCurrentPsw),
            formatMoneyPsw(row.bucket1To30Psw),
            formatMoneyPsw(row.bucket31To60Psw),
            formatMoneyPsw(row.bucket61To90Psw),
            formatMoneyPsw(row.bucket91PlusPsw),
          ]) ?? [],
      },
    ],
    [data],
  );
  return {
    title: 'Credit Exposure Report',
    description: 'Outstanding customer credit balances with aging buckets.',
    generatedAt: data?.generatedAt,
    filters: [bucketFilter(context)],
    summary: [
      { label: 'Customers', value: count(data?.totals.customers) },
      { label: 'Outstanding', value: formatMoneyPsw(data?.totals.outstandingPsw ?? 0) },
      { label: '31-60 days', value: formatMoneyPsw(data?.totals.bucket31To60Psw ?? 0) },
      { label: '91+ days', value: formatMoneyPsw(data?.totals.bucket91PlusPsw ?? 0) },
    ],
    sections,
    ...queryState(query),
    emptyMessage: 'No outstanding customer credit exposure found.',
    csvFilename: 'credit-exposure-report.csv',
  };
}

export function useCustomerCreditAgingDetailReport(context: ReportContext): ReportResult {
  const { applied, draft, access, options } = context;
  const query = useGetCustomerCreditAgingDetailReportQuery(
    {
      customerId: applied?.customerId ?? null,
      agingBucket: applied?.creditAgingBucket ?? null,
      ...queryRange(context),
    },
    { skip: !access.creditExposure || !applied },
  );
  const data = query.data;
  const sections = useMemo(
    () => [
      {
        heading: 'Open Credit Items',
        headers: [
          'Charge Date',
          'Customer',
          'Telephone',
          'Source',
          'Reference',
          'Bucket',
          'Age (days)',
          'Charge',
          'Allocated',
          'Outstanding',
        ],
        groups: [
          { header: 'Customer', fields: ['Customer', 'Telephone'] },
          { header: 'Item', fields: ['Source', 'Reference'] },
          { header: 'Age', fields: ['Bucket', 'Age (days)'] },
          { header: 'Amounts', fields: ['Charge', 'Allocated'] },
        ],
        rows:
          data?.rows.map((row) => [
            formatDate(row.chargeCreatedAt),
            row.customerName,
            orDash(row.telephone),
            row.sourceLabel,
            creditReference(row),
            CREDIT_AGING_BUCKET_LABELS[row.agingBucket] ?? row.agingBucket,
            String(row.ageDays),
            formatMoneyPsw(row.chargeAmountPsw),
            formatMoneyPsw(row.allocatedAmountPsw),
            formatMoneyPsw(row.outstandingAmountPsw),
          ]) ?? [],
      },
    ],
    [data],
  );
  return {
    title: 'Customer Credit Aging Detail Report',
    description:
      'Open customer credit items with age, allocation progress, and outstanding balance.',
    generatedAt: data?.generatedAt,
    filters: [
      {
        label: 'Customer',
        value: optionName(options.customers, draft.customerId, 'All customers'),
      },
      bucketFilter(context),
      ...dateFilters(context),
    ],
    summary: [
      { label: 'Open items', value: count(data?.totals.items) },
      { label: 'Customers', value: count(data?.totals.customers) },
      { label: 'Outstanding', value: formatMoneyPsw(data?.totals.outstandingAmountPsw ?? 0) },
      { label: 'Allocated', value: formatMoneyPsw(data?.totals.allocatedAmountPsw ?? 0) },
    ],
    sections,
    ...queryState(query),
    emptyMessage: 'No open credit items matched the selected filters.',
    csvFilename: 'customer-credit-aging-detail-report.csv',
  };
}
