import { BadRequest } from '@/server/utils/http-error';
import {
  listAttendanceReportRowsRepo,
  listEmployeeMasterReportRowsRepo,
  listLeaveRequestReportRowsRepo,
} from '../repository';
import { parseDateInput } from './report-date';

export async function getEmployeeMasterReportSvc(input: {
  companyId: string;
  branchId?: string | null;
  departmentId?: string | null;
  status?: number | null;
  search?: string | null;
}) {
  const rows = await listEmployeeMasterReportRowsRepo(input);

  return {
    filters: input,
    generatedAt: new Date().toISOString(),
    totals: {
      employees: rows.length,
      activeEmployees: rows.filter((row) => row.employmentStatus === 0).length,
      withUserAccounts: rows.filter((row) => row.hasUserAccount).length,
    },
    rows: rows.map((row) => ({
      ...row,
      hireDate: row.hireDate?.toISOString() ?? null,
      createdAt: row.createdAt?.toISOString() ?? null,
    })),
  };
}

export async function getAttendanceReportSvc(input: {
  companyId: string;
  from: string;
  to: string;
  employeeId?: string | null;
  branchId?: string | null;
}) {
  const from = parseDateInput(input.from);
  const to = parseDateInput(input.to, true);
  if (to < from) {
    throw BadRequest('Invalid date range');
  }

  const rows = await listAttendanceReportRowsRepo({
    companyId: input.companyId,
    from,
    to,
    employeeId: input.employeeId ?? null,
    branchId: input.branchId ?? null,
  });

  return {
    filters: { ...input, from: from.toISOString(), to: to.toISOString() },
    generatedAt: new Date().toISOString(),
    totals: {
      records: rows.length,
      workedMinutes: rows.reduce((sum, row) => sum + Number(row.minutesWorked ?? 0), 0),
      checkedIn: rows.filter((row) => row.checkInAt).length,
      checkedOut: rows.filter((row) => row.checkOutAt).length,
    },
    rows: rows.map((row) => ({
      ...row,
      attendanceDate: row.attendanceDate.toISOString(),
      checkInAt: row.checkInAt?.toISOString() ?? null,
      checkOutAt: row.checkOutAt?.toISOString() ?? null,
      createdAt: row.createdAt?.toISOString() ?? null,
    })),
  };
}

export async function getLeaveRequestsReportSvc(input: {
  companyId: string;
  from: string;
  to: string;
  employeeId?: string | null;
  status?: number | null;
}) {
  const from = parseDateInput(input.from);
  const to = parseDateInput(input.to, true);
  if (to < from) {
    throw BadRequest('Invalid date range');
  }

  const rows = await listLeaveRequestReportRowsRepo({
    companyId: input.companyId,
    from,
    to,
    employeeId: input.employeeId ?? null,
    status: input.status ?? null,
  });

  return {
    filters: { ...input, from: from.toISOString(), to: to.toISOString() },
    generatedAt: new Date().toISOString(),
    totals: {
      requests: rows.length,
      daysRequested: rows.reduce((sum, row) => sum + Number(row.daysCount ?? 0), 0),
      approved: rows.filter((row) => row.status === 1).length,
      pending: rows.filter((row) => row.status === 0).length,
    },
    rows: rows.map((row) => ({
      ...row,
      dateFrom: row.dateFrom.toISOString(),
      dateTo: row.dateTo.toISOString(),
      approvedAt: row.approvedAt?.toISOString() ?? null,
      createdAt: row.createdAt?.toISOString() ?? null,
    })),
  };
}
