import { useCallback, useMemo, useState } from 'react';
import type { DateRange } from 'react-day-picker';
import { useServerTable } from '@/shared/datatable';
import { ALL } from '@/shared/layout';
import {
  useListEmployeeOptionsQuery,
  useListLeaveRequestsQuery,
  useListLeaveTypeOptionsQuery,
} from '../api/hr.api';
import { fromDateParam, toDateParam, todayDateParam } from '../utils/attendance';

/** Leave history filters (employee, type, status, dates), paging and the selected audit trail. */
export function useLeaveHistory() {
  const [employeeId, setEmployeeId] = useState(ALL);
  const [leaveTypeId, setLeaveTypeId] = useState(ALL);
  const [status, setStatus] = useState(ALL);
  const [dateFrom, setDateFrom] = useState(todayDateParam);
  const [dateTo, setDateTo] = useState(todayDateParam);
  const [auditId, setAuditId] = useState('');

  const table = useServerTable({
    resetKey: [employeeId, leaveTypeId, status, dateFrom, dateTo].join('|'),
  });
  const result = useListLeaveRequestsQuery({
    page: table.page,
    pageSize: table.pageSize,
    employeeId: employeeId === ALL ? null : employeeId,
    leaveTypeId: leaveTypeId === ALL ? null : leaveTypeId,
    status: status === ALL ? null : Number(status),
    dateFrom,
    dateTo,
  });
  const { data: employees = [] } = useListEmployeeOptionsQuery();
  const { data: leaveTypes = [] } = useListLeaveTypeOptionsQuery();

  const options = useMemo(
    () => ({
      employees: employees.map((e) => ({ value: e.id, label: e.displayName })),
      leaveTypes: leaveTypes.map((t) => ({ value: t.id, label: t.name })),
    }),
    [employees, leaveTypes],
  );
  const range: DateRange = { from: fromDateParam(dateFrom), to: fromDateParam(dateTo) };
  const setRange = useCallback((value: DateRange | undefined) => {
    setDateFrom(toDateParam(value?.from));
    setDateTo(toDateParam(value?.to));
  }, []);
  const reset = useCallback(() => {
    setEmployeeId(ALL);
    setLeaveTypeId(ALL);
    setStatus(ALL);
    setDateFrom(todayDateParam());
    setDateTo(todayDateParam());
  }, []);

  const today = todayDateParam();
  return {
    table,
    result,
    options,
    filters: { employeeId, setEmployeeId, leaveTypeId, setLeaveTypeId, status, setStatus },
    range,
    setRange,
    reset,
    filtered:
      employeeId !== ALL ||
      leaveTypeId !== ALL ||
      status !== ALL ||
      dateFrom !== today ||
      dateTo !== today,
    auditId,
    setAuditId,
  };
}
