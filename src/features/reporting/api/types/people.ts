export interface EmployeeMasterReportRow {
  id: string;
  employeeNumber: string;
  displayName: string;
  email?: string | null;
  telephone: string;
  employmentStatus: number;
  employmentType: number;
  hireDate?: string | null;
  branchId?: string | null;
  branchName?: string | null;
  locationId?: string | null;
  locationName?: string | null;
  departmentId?: string | null;
  departmentName?: string | null;
  jobTitleId?: string | null;
  jobTitleName?: string | null;
  supervisorEmployeeId?: string | null;
  supervisorName?: string | null;
  hasUserAccount: boolean;
  paymentMethod?: string | null;
  bankName?: string | null;
  mobileMoneyNumber?: string | null;
  createdAt?: string | null;
}

export interface EmployeeMasterReport {
  filters: Record<string, unknown>;
  generatedAt: string;
  totals: {
    employees: number;
    activeEmployees: number;
    withUserAccounts: number;
  };
  rows: EmployeeMasterReportRow[];
}

export interface AttendanceReportRow {
  id: string;
  employeeId: string;
  employeeNumber?: string | null;
  employeeName?: string | null;
  branchId?: string | null;
  branchName?: string | null;
  locationId?: string | null;
  locationName?: string | null;
  attendanceDate: string;
  checkInAt?: string | null;
  checkOutAt?: string | null;
  minutesWorked?: number | null;
  status: number;
  createdAt?: string | null;
}

export interface AttendanceReport {
  filters: Record<string, unknown>;
  generatedAt: string;
  totals: {
    records: number;
    workedMinutes: number;
    checkedIn: number;
    checkedOut: number;
  };
  rows: AttendanceReportRow[];
}

export interface LeaveRequestsReportRow {
  id: string;
  employeeId: string;
  employeeNumber?: string | null;
  employeeName?: string | null;
  supervisorEmployeeId?: string | null;
  leaveTypeId: string;
  leaveTypeName: string;
  leaveTypeIsPaid: boolean;
  dateFrom: string;
  dateTo: string;
  daysCount: number;
  managerApprovalStatus: number;
  status: number;
  reason?: string | null;
  rejectionReason?: string | null;
  approvedAt?: string | null;
  createdAt?: string | null;
}

export interface LeaveRequestsReport {
  filters: Record<string, unknown>;
  generatedAt: string;
  totals: {
    requests: number;
    daysRequested: number;
    approved: number;
    pending: number;
  };
  rows: LeaveRequestsReportRow[];
}

export interface PayrollRegisterReportRow {
  id: string;
  payrollRunId: string;
  employeeId: string;
  employeeNumber: string;
  employeeName: string;
  branchId?: string | null;
  branchName?: string | null;
  departmentName?: string | null;
  jobTitleName?: string | null;
  basePayPsw: number;
  grossPayPsw: number;
  totalDeductionsPsw: number;
  netPayPsw: number;
  currencyCode: string;
  status?: string | null;
}

export interface PayrollRegisterReport {
  filters: Record<string, unknown>;
  generatedAt: string;
  payrollCycle: {
    id: string;
    name: string;
    periodStart?: string | null;
    periodEnd?: string | null;
    paymentDate?: string | null;
    status: number;
  };
  payrollRun: {
    id: string;
    status: number;
    approvedAt?: string | null;
    createdAt?: string | null;
  };
  totals: {
    employees: number;
    basePayPsw: number;
    grossPayPsw: number;
    totalDeductionsPsw: number;
    netPayPsw: number;
  };
  rows: PayrollRegisterReportRow[];
}

export interface PayrollOvertimeReportRow {
  id: string;
  employeeId: string;
  employeeNumber?: string | null;
  employeeName?: string | null;
  branchId?: string | null;
  branchName?: string | null;
  departmentName?: string | null;
  overtimeMinutes: number;
  ratePerHourPsw: number;
  multiplierPct: number;
  approvalStatus: number;
  approvedAt?: string | null;
  notes?: string | null;
  createdAt?: string | null;
}

export interface PayrollOvertimeReport {
  filters: Record<string, unknown>;
  generatedAt: string;
  payrollCycle: {
    id: string;
    name: string;
    periodStart?: string | null;
    periodEnd?: string | null;
    paymentDate?: string | null;
    status: number;
  };
  totals: {
    rows: number;
    overtimeMinutes: number;
    estimatedAmountPsw: number;
  };
  rows: PayrollOvertimeReportRow[];
}

export interface PayrollAdjustmentsReportRow {
  id: string;
  employeeId: string;
  employeeNumber?: string | null;
  employeeName?: string | null;
  branchId?: string | null;
  branchName?: string | null;
  departmentName?: string | null;
  itemType: number;
  code: string;
  name: string;
  amountPsw: number;
  isTaxable: boolean;
  approvalStatus: number;
  approvedAt?: string | null;
  notes?: string | null;
  createdAt?: string | null;
}

export interface PayrollAdjustmentsReport {
  filters: Record<string, unknown>;
  generatedAt: string;
  payrollCycle: {
    id: string;
    name: string;
    periodStart?: string | null;
    periodEnd?: string | null;
    paymentDate?: string | null;
    status: number;
  };
  totals: {
    rows: number;
    earningsPsw: number;
    deductionsPsw: number;
  };
  rows: PayrollAdjustmentsReportRow[];
}
