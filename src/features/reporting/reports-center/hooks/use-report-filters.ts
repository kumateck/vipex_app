import { useCallback, useEffect, useMemo, useState } from 'react';
import { ALL } from '@/shared/layout';
import type { DeliveryFeeCharge, HomeDeliveryStatus } from '@/shared/reporting/home-delivery-fees';
import type { ReportKey, ReportLoadFilters } from '../types/reports-center.types';
import { todayDateInputValue } from '../utils/report-format';

/** Parameter values as the controls hold them: `ALL` means no filter. */
export interface ReportFilterDraft {
  branchId: string;
  destinationBranchId: string;
  departmentId: string;
  employeeId: string;
  customerId: string;
  payrollCycleId: string;
  riderUserId: string;
  deliveryCashierUserId: string;
  from: string;
  to: string;
  employeeStatus: string;
  leaveStatus: string;
  cashConfirmationStatus: string;
  expenseRequestStatus: string;
  creditAgingBucket: string;
  deliveryStatus: HomeDeliveryStatus | typeof ALL;
  feeCharge: DeliveryFeeCharge | typeof ALL;
  employeeSearch: string;
}

export type SetReportFilter = <K extends keyof ReportFilterDraft>(
  key: K,
  value: ReportFilterDraft[K],
) => void;

function initialDraft(): ReportFilterDraft {
  const today = todayDateInputValue();
  return {
    branchId: ALL,
    destinationBranchId: ALL,
    departmentId: ALL,
    employeeId: ALL,
    customerId: ALL,
    payrollCycleId: ALL,
    riderUserId: ALL,
    deliveryCashierUserId: ALL,
    from: today,
    to: today,
    employeeStatus: ALL,
    leaveStatus: ALL,
    cashConfirmationStatus: ALL,
    expenseRequestStatus: ALL,
    creditAgingBucket: ALL,
    deliveryStatus: ALL,
    feeCharge: ALL,
    employeeSearch: '',
  };
}

const id = (value: string) => (value !== ALL ? value : null);
const status = (value: string) => (value !== ALL ? Number(value) : null);

export function toLoadFilters(reportKey: ReportKey, draft: ReportFilterDraft): ReportLoadFilters {
  return {
    reportKey,
    branchId: id(draft.branchId),
    destinationBranchId: id(draft.destinationBranchId),
    departmentId: id(draft.departmentId),
    employeeId: id(draft.employeeId),
    customerId: id(draft.customerId),
    payrollCycleId: id(draft.payrollCycleId),
    riderUserId: id(draft.riderUserId),
    deliveryCashierUserId: id(draft.deliveryCashierUserId),
    from: draft.from,
    to: draft.to,
    employeeStatus: status(draft.employeeStatus),
    leaveStatus: status(draft.leaveStatus),
    cashConfirmationStatus: status(draft.cashConfirmationStatus),
    expenseRequestStatus: status(draft.expenseRequestStatus),
    creditAgingBucket: id(draft.creditAgingBucket),
    deliveryStatus: draft.deliveryStatus !== ALL ? draft.deliveryStatus : null,
    feeCharge: draft.feeCharge !== ALL ? draft.feeCharge : null,
    employeeSearch: draft.employeeSearch || '',
  };
}

/** True when the chosen parameters differ from the ones last loaded (the report key aside). */
export function hasFilterChanges(next: ReportLoadFilters, loaded: ReportLoadFilters) {
  return (Object.keys(next) as Array<keyof ReportLoadFilters>).some(
    (key) => key !== 'reportKey' && next[key] !== loaded[key],
  );
}

/**
 * Active report and its parameters. The report runs only on Load: `applied` holds the parameters of
 * the last Load for the active report, so editing a control does not refetch.
 */
export function useReportFilters(initialReport: ReportKey, availableReports: ReportKey[]) {
  const [activeReport, setActiveReport] = useState<ReportKey>(initialReport);
  const [values, setValues] = useState(initialDraft);
  const [loaded, setLoaded] = useState<ReportLoadFilters | null>(null);

  useEffect(() => {
    const nextReport = availableReports[0];
    if (!nextReport) return;
    if (!availableReports.includes(activeReport)) setActiveReport(nextReport);
  }, [activeReport, availableReports]);

  useEffect(() => {
    setActiveReport(initialReport);
  }, [initialReport]);

  const setFilter = useCallback<SetReportFilter>((key, value) => {
    setValues((current) => {
      if (key === 'branchId' && current.branchId !== value) {
        return { ...current, branchId: value, riderUserId: ALL, deliveryCashierUserId: ALL };
      }
      return { ...current, [key]: value };
    });
  }, []);

  const draft = useMemo(() => toLoadFilters(activeReport, values), [activeReport, values]);
  const applied = loaded?.reportKey === activeReport ? loaded : null;
  const hasPendingChanges = !applied || hasFilterChanges(draft, applied);
  const load = useCallback(() => setLoaded(draft), [draft]);
  const reset = useCallback(() => setValues(initialDraft()), []);

  return {
    activeReport,
    setActiveReport,
    values,
    setFilter,
    draft,
    applied,
    hasPendingChanges,
    load,
    reset,
  };
}

export type ReportFiltersState = ReturnType<typeof useReportFilters>;
