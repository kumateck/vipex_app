import { useCallback, useMemo, useState } from 'react';
import { toast } from 'sonner';
import type { DateRange } from 'react-day-picker';
import { useListBranchOptionsQuery } from '@/features/branches';
import { getErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useServerTable } from '@/shared/datatable';
import { ALL } from '@/shared/layout';
import {
  useCheckInAttendanceMutation,
  useCheckOutAttendanceMutation,
  useListAttendanceQuery,
  useListEmployeeOptionsQuery,
} from '../api/hr.api';
import { fromDateParam, toDateParam, todayDateParam } from '../utils/attendance';

/** Attendance list filters (employee, branch, date range), paging, and check in / check out. */
export function useAttendancePage() {
  const [employeeId, setEmployeeId] = useState(ALL);
  const [branchId, setBranchId] = useState(ALL);
  const [from, setFrom] = useState(todayDateParam);
  const [to, setTo] = useState(todayDateParam);
  const selectedEmployeeId = employeeId === ALL ? '' : employeeId;
  const selectedBranchId = branchId === ALL ? '' : branchId;

  const table = useServerTable({ resetKey: `${employeeId}|${branchId}|${from}|${to}` });
  const hasRange = Boolean(from && to);
  const result = useListAttendanceQuery(
    {
      from,
      to,
      employeeId: selectedEmployeeId || null,
      branchId: selectedBranchId || null,
      page: table.page,
      pageSize: table.pageSize,
    },
    { skip: !hasRange },
  );
  const { data: employees = [] } = useListEmployeeOptionsQuery();
  const { data: branches = [] } = useListBranchOptionsQuery();
  const [checkIn, { isLoading: checkingIn }] = useCheckInAttendanceMutation();
  const [checkOut, { isLoading: checkingOut }] = useCheckOutAttendanceMutation();

  const employeeOptions = useMemo(
    () => employees.map((e) => ({ value: e.id, label: `${e.displayName} (${e.employeeNumber})` })),
    [employees],
  );
  const branchOptions = useMemo(
    () => branches.map((b) => ({ value: b.id, label: b.name })),
    [branches],
  );
  const range: DateRange = { from: fromDateParam(from), to: fromDateParam(to) };
  const setRange = useCallback((value: DateRange | undefined) => {
    setFrom(toDateParam(value?.from));
    setTo(toDateParam(value?.to));
  }, []);

  const runCheckIn = useCallback(async () => {
    const employee = employees.find((item) => item.id === selectedEmployeeId);
    try {
      await checkIn({
        employeeId: selectedEmployeeId,
        branchId: employee?.branchId ?? null,
        locationId: employee?.locationId ?? null,
      }).unwrap();
      toast.success('Checked in');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Check in failed'));
    }
  }, [checkIn, employees, selectedEmployeeId]);

  const runCheckOut = useCallback(async () => {
    try {
      await checkOut({ employeeId: selectedEmployeeId }).unwrap();
      toast.success('Checked out');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Check out failed'));
    }
  }, [checkOut, selectedEmployeeId]);

  const reset = useCallback(() => {
    setEmployeeId(ALL);
    setBranchId(ALL);
    setFrom(todayDateParam());
    setTo(todayDateParam());
  }, []);

  const today = todayDateParam();
  return {
    table,
    result,
    hasRange,
    filters: { employeeId, setEmployeeId, branchId, setBranchId, range, setRange },
    options: { employees: employeeOptions, branches: branchOptions },
    filtered: employeeId !== ALL || branchId !== ALL || from !== today || to !== today,
    reset,
    canCheck: Boolean(selectedEmployeeId),
    checkIn: runCheckIn,
    checkOut: runCheckOut,
    checkingIn,
    checkingOut,
  };
}
