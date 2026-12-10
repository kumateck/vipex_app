import { describe, expect, it } from 'bun:test';
import { EmploymentStatus, EmploymentType } from '@/db/schemas/enums';
import { formatMoneyPsw } from '@/features/payroll/components/payroll-inputs/payroll-input-utils';
import { buildPayslipHtml, escapeHtml } from '@/features/payroll/utils/payslip-print';
import {
  CYCLE_ACTION_CONFIRM,
  cycleActionAllowed,
  cycleStatus,
  runStatus,
} from '@/features/payroll/utils/payroll-status';
import { formatMinutes, fromDateParam, toDateParam } from '../utils/attendance';
import {
  NO_MANAGER,
  emptyEmployee,
  employeeFormSchema,
  toCreateEmployeePayload,
  toUpdateEmployeePayload,
} from '../utils/employee-form';
import { leaveStatus, managerApproval } from '../utils/leave-status';

const issues = (values: unknown) => {
  const result = employeeFormSchema.safeParse(values);
  return Object.fromEntries((result.error?.issues ?? []).map((i) => [i.path.join('.'), i.message]));
};

describe('employee form', () => {
  const valid = {
    ...emptyEmployee(false),
    employeeNumber: ' EMP-7 ',
    firstName: ' Ama ',
    lastName: 'Mensah',
    telephone: '0240000000',
  };

  it('keeps the old Save rules, now per field', () => {
    expect(issues({ ...emptyEmployee(false) })).toEqual({
      employeeNumber: 'Employee number is required',
      firstName: 'First name is required',
      lastName: 'Last name is required',
      telephone: 'Telephone must be exactly 10 digits',
    });
    expect(
      issues({ ...emptyEmployee(true), firstName: 'A', lastName: 'B', telephone: '0240000000' }),
    ).toEqual({});
  });

  it('requires bank details for bank payment and a number for mobile money', () => {
    expect(Object.keys(issues({ ...valid, paymentMethod: 'bank' }))).toEqual([
      'bankName',
      'bankAccountName',
      'bankAccountNumber',
    ]);
    expect(issues({ ...valid, paymentMethod: 'mobile_money' })).toEqual({
      mobileMoneyNumber: 'Mobile money number is required for mobile money payment',
    });
  });

  it('builds the same create body as before (hire date today, no dates or photo)', () => {
    const body = toCreateEmployeePayload(
      employeeFormSchema.parse(valid),
      new Date('2026-11-12T10:00:00Z'),
    );
    expect(body).toEqual({
      employeeNumber: 'EMP-7',
      firstName: 'Ama',
      middleName: null,
      lastName: 'Mensah',
      email: null,
      telephone: '0240000000',
      paymentMethod: null,
      bankName: null,
      bankAccountName: null,
      bankAccountNumber: null,
      mobileMoneyNumber: null,
      branchId: null,
      locationId: null,
      departmentId: null,
      jobTitleId: null,
      supervisorEmployeeId: null,
      employmentStatus: EmploymentStatus.ACTIVE,
      employmentType: EmploymentType.FULL_TIME,
      hireDate: '2026-11-12',
    });
  });

  it('builds the update body with dates, reason and the resolved photo', () => {
    const values = employeeFormSchema.parse({
      ...valid,
      isEditing: true,
      supervisorEmployeeId: 'emp_2',
      confirmationDate: new Date(2026, 0, 31),
      terminationReason: '  ',
    });
    const body = toUpdateEmployeePayload(values, 'https://cdn/x.png');
    expect(body.supervisorEmployeeId).toBe('emp_2');
    expect(body.confirmationDate).toBe('2026-01-31');
    expect(body.terminationDate).toBeNull();
    expect(body.terminationReason).toBeNull();
    expect(body.profileImageUrl).toBe('https://cdn/x.png');
    expect('employeeNumber' in body).toBe(false);
    const noManager = toUpdateEmployeePayload(
      { ...values, supervisorEmployeeId: NO_MANAGER },
      null,
    );
    expect(noManager.supervisorEmployeeId).toBeNull();
  });
});

describe('leave and attendance helpers', () => {
  it('labels leave status and the manager step as before', () => {
    expect(leaveStatus(1).label).toBe('Approved');
    expect(leaveStatus(99).label).toBe('Pending');
    expect(managerApproval(1, false).label).toBe('Auto-approved');
    expect(managerApproval(1, true).label).toBe('Approved');
    expect(managerApproval(2, true).tone).toBe('danger');
  });

  it('formats worked minutes and date params', () => {
    expect(formatMinutes(125)).toBe('2h 5m');
    expect(formatMinutes(0)).toBe('-');
    expect(toDateParam(new Date(2026, 10, 3))).toBe('2026-11-03');
    expect(toDateParam(undefined)).toBe('');
    expect(fromDateParam('2026-11-03')?.getDate()).toBe(3);
  });
});

describe('payroll cycle rules', () => {
  it('enables actions by the same status rules as before', () => {
    const open = { status: 1, journalBatchId: null };
    const approved = { status: 3, journalBatchId: null };
    const posted = { status: 4, journalBatchId: 'jb_1' };
    expect(cycleActionAllowed('run', open)).toBe(true);
    expect(cycleActionAllowed('run', approved)).toBe(false);
    expect(cycleActionAllowed('journalize', approved)).toBe(true);
    expect(cycleActionAllowed('journalize', open)).toBe(false);
    expect(cycleActionAllowed('reverse', posted)).toBe(true);
    expect(cycleActionAllowed('reverse', approved)).toBe(false);
    expect(cycleActionAllowed('reopen', posted)).toBe(false);
  });

  it('asks before approve, post, reverse and reopen, but not run', () => {
    expect(Object.keys(CYCLE_ACTION_CONFIRM).sort()).toEqual([
      'approve',
      'journalize',
      'reopen',
      'reverse',
    ]);
  });

  it('labels cycle and run status, unknown as Draft', () => {
    expect(cycleStatus(4).label).toBe('Posted');
    expect(cycleStatus(42).label).toBe('Draft');
    expect(runStatus(null).label).toBe('Not run');
    expect(runStatus(5).tone).toBe('danger');
  });
});

describe('payroll money and printing', () => {
  it('formats pesewas and survives unknown currency codes', () => {
    expect(formatMoneyPsw(350000)).toContain('3,500.00');
    expect(formatMoneyPsw(1250, 'cedis')).toBe('12.50 cedis');
  });

  it('escapes names in the printed payslip', () => {
    expect(escapeHtml(`<b>"A&B"</b>`)).toBe('&lt;b&gt;&quot;A&amp;B&quot;&lt;/b&gt;');
    const html = buildPayslipHtml({
      companyName: 'VIPEX',
      payslipNumber: 'PS-1',
      employeeName: '<script>alert(1)</script>',
      employeeNumber: 'E1',
      payrollCycleName: 'Nov',
      currencyCode: 'GHS',
      basePayPsw: 100,
      grossPayPsw: 100,
      totalDeductionsPsw: 0,
      netPayPsw: 100,
      items: [],
    });
    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).toContain('&lt;script&gt;');
  });
});
