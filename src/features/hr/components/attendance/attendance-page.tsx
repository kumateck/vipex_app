import { useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { DateRangePicker } from '@/components/ui/date-range-picker';
import {
  ServerDataTable,
  serverListProps,
  StackedCell,
  type VxColumnDef,
} from '@/shared/datatable';
import { FilterBar, FilterSelect, ListPage } from '@/shared/layout';
import type { AttendanceRecord } from '../../api/hr.api';
import { useAttendancePage } from '../../hooks/use-attendance-page';
import { formatClockTime, formatMinutes } from '../../utils/attendance';
import { orDash } from '../../utils/hr-table-cells';

const getRowId = (row: AttendanceRecord) => row.id;

/** Attendance (ERP list template): filter by employee, branch and dates; check an employee in or out. */
export function AttendancePage() {
  const page = useAttendancePage();
  const { filters, options } = page;

  const columns = useMemo<VxColumnDef<AttendanceRecord>[]>(
    () => [
      { id: 'date', header: 'Date', cell: ({ row }) => row.original.attendanceDate.slice(0, 10) },
      {
        // Employee group: name, then where they work.
        id: 'employee',
        header: 'Employee',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Name', value: orDash(row.original.employeeName), strong: true },
              { label: 'Branch', value: orDash(row.original.branchName) },
              { label: 'Location', value: orDash(row.original.locationName) },
            ]}
          />
        ),
      },
      {
        // Time group: check in, check out, minutes worked.
        id: 'time',
        header: 'Time',
        cell: ({ row }) => (
          <StackedCell
            className="min-w-32"
            lines={[
              { label: 'Check in', value: formatClockTime(row.original.checkInAt) },
              { label: 'Check out', value: formatClockTime(row.original.checkOutAt) },
              {
                label: 'Worked',
                value: formatMinutes(row.original.minutesWorked),
                strong: true,
              },
            ]}
          />
        ),
      },
    ],
    [],
  );

  return (
    <ListPage
      title="Attendance"
      description="Check-in and check-out records. Pick one employee to check them in or out."
      actions={
        <>
          <Button
            variant="outline"
            disabled={!page.canCheck || page.checkingOut}
            onClick={() => void page.checkOut()}
          >
            Check out
          </Button>
          <Button disabled={!page.canCheck || page.checkingIn} onClick={() => void page.checkIn()}>
            Check in
          </Button>
        </>
      }
    >
      <ServerDataTable
        label="Attendance"
        tableId="hr-attendance"
        columns={columns}
        getRowId={getRowId}
        columnToggle
        emptyTitle={page.hasRange ? 'No attendance records found' : 'Choose a date range'}
        toolbar={
          <FilterBar active={page.filtered} onReset={page.reset}>
            <FilterSelect
              label="Employee"
              allLabel="All employees"
              value={filters.employeeId}
              onChange={filters.setEmployeeId}
              options={options.employees}
              className="w-56"
            />
            <FilterSelect
              label="Branch"
              allLabel="All branches"
              value={filters.branchId}
              onChange={filters.setBranchId}
              options={options.branches}
            />
            <div className="w-64">
              <DateRangePicker
                value={filters.range}
                onChange={filters.setRange}
                placeholder="Select attendance range"
              />
            </div>
          </FilterBar>
        }
        {...serverListProps(page.table, page.result, 'Attendance could not be loaded.')}
      />
    </ListPage>
  );
}
