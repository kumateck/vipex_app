import { memo } from 'react';
import type { ReactNode } from 'react';
import { DateRangePicker } from '@/components/ui/date-range-picker';
import { FilterSelect } from '@/shared/layout';
import {
  DELIVERY_FEE_CHARGE_LABELS,
  HOME_DELIVERY_STATUS_LABELS,
} from '@/shared/reporting/home-delivery-fees';
import { ReportPeriodPresets } from './report-period-presets';
import type { ReportFilterDraft, SetReportFilter } from '../../hooks/use-report-filters';
import type { ReportOption, ReportOptions } from '../../types/reports-center.types';
import type { ReportFilterField } from '../../utils/report-filter-fields';
import { parseDateInputValue, toDateInputValue } from '../../utils/report-format';
import {
  CASH_CONFIRMATION_STATUS_LABELS,
  CREDIT_AGING_BUCKET_LABELS,
  EMPLOYMENT_STATUS_LABELS,
  EXPENSE_REQUEST_STATUS_LABELS,
  LEAVE_STATUS_LABELS,
} from '../../utils/report-labels';

const toOptions = (items: readonly ReportOption[]) =>
  items.map((item) => ({ value: item.id, label: item.name }));
const fromLabels = (labels: Record<string | number, string>) =>
  Object.entries(labels).map(([value, label]) => ({ value, label }));

type SelectKey = Exclude<keyof ReportFilterDraft, 'from' | 'to' | 'employeeSearch'>;

interface SelectSpec {
  key: SelectKey;
  label: string;
  allLabel: string;
  options: Array<{ value: string; label: string }>;
}

function selectSpec(field: ReportFilterField, options: ReportOptions): SelectSpec | null {
  switch (field.kind) {
    case 'branch':
      return {
        key: 'branchId',
        label: field.label ?? 'Branch',
        allLabel: 'All branches',
        options: toOptions(options.branches),
      };
    case 'destinationBranch':
      return {
        key: 'destinationBranchId',
        label: 'Destination branch',
        allLabel: 'All branches',
        options: toOptions(options.branches),
      };
    case 'department':
      return {
        key: 'departmentId',
        label: 'Department',
        allLabel: 'All departments',
        options: toOptions(options.departments),
      };
    case 'employee':
      return {
        key: 'employeeId',
        label: 'Employee',
        allLabel: 'All employees',
        options: toOptions(options.employees),
      };
    case 'payrollCycle':
      return {
        key: 'payrollCycleId',
        label: 'Payroll cycle',
        allLabel: 'Select payroll cycle',
        options: toOptions(options.payrollCycles),
      };
    case 'customer':
      return {
        key: 'customerId',
        label: 'Customer',
        allLabel: field.required ? 'Select customer' : 'All customers',
        options: toOptions(options.customers),
      };
    case 'rider':
      return {
        key: 'riderUserId',
        label: 'Rider',
        allLabel: 'All riders',
        options: toOptions(options.riders),
      };
    case 'deliveryCashier':
      return {
        key: 'deliveryCashierUserId',
        label: 'Delivery cashier',
        allLabel: 'All delivery cashiers',
        options: toOptions(options.deliveryCashiers),
      };
    case 'employeeStatus':
      return {
        key: 'employeeStatus',
        label: 'Status',
        allLabel: 'All statuses',
        options: fromLabels(EMPLOYMENT_STATUS_LABELS),
      };
    case 'leaveStatus':
      return {
        key: 'leaveStatus',
        label: 'Status',
        allLabel: 'All statuses',
        options: fromLabels(LEAVE_STATUS_LABELS),
      };
    case 'cashConfirmationStatus':
      return {
        key: 'cashConfirmationStatus',
        label: 'Status',
        allLabel: 'All statuses',
        options: fromLabels(CASH_CONFIRMATION_STATUS_LABELS),
      };
    case 'expenseRequestStatus':
      return {
        key: 'expenseRequestStatus',
        label: 'Status',
        allLabel: 'All statuses',
        options: fromLabels(EXPENSE_REQUEST_STATUS_LABELS),
      };
    case 'creditAgingBucket':
      return {
        key: 'creditAgingBucket',
        label: 'Aging bucket',
        allLabel: 'All buckets',
        options: fromLabels(CREDIT_AGING_BUCKET_LABELS),
      };
    case 'deliveryStatus':
      return {
        key: 'deliveryStatus',
        label: 'Status',
        allLabel: 'All statuses',
        options: fromLabels(HOME_DELIVERY_STATUS_LABELS),
      };
    case 'feeCharge':
      return {
        key: 'feeCharge',
        label: 'Delivery fee',
        allLabel: 'All deliveries',
        options: fromLabels(DELIVERY_FEE_CHARGE_LABELS),
      };
    default:
      return null;
  }
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <span aria-hidden="true" className="text-muted-foreground text-xs">
        {label}
      </span>
      {children}
    </div>
  );
}

/** One report parameter: a filter dropdown or the date range. Search is the FilterBar's own box. */
export const ReportFilterControl = memo(function ReportFilterControl({
  field,
  values,
  setFilter,
  options,
}: {
  field: ReportFilterField;
  values: ReportFilterDraft;
  setFilter: SetReportFilter;
  options: ReportOptions;
}) {
  if (field.kind === 'dateRange') {
    const range = (
      <Field label="Date range">
        <DateRangePicker
          className="w-64"
          value={{ from: parseDateInputValue(values.from), to: parseDateInputValue(values.to) }}
          onChange={(range) => {
            setFilter('from', toDateInputValue(range?.from));
            setFilter('to', toDateInputValue(range?.to));
          }}
          placeholder="Select date range"
        />
      </Field>
    );
    if (!field.presets) return range;
    return (
      <>
        <Field label="Period">
          <ReportPeriodPresets from={values.from} to={values.to} setFilter={setFilter} />
        </Field>
        {range}
      </>
    );
  }
  const spec = selectSpec(field, options);
  if (!spec) return null;
  return (
    <Field label={spec.label}>
      <FilterSelect
        label={spec.label}
        allLabel={spec.allLabel}
        value={values[spec.key]}
        onChange={(value) => setFilter(spec.key, value)}
        options={spec.options}
      />
    </Field>
  );
});
