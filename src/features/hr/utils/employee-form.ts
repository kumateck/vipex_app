import { z } from 'zod';
import { EmploymentStatus, EmploymentType } from '@/db/schemas/enums';
import { isTenDigitPhone, normalizePhoneDigits, phoneLengthMessage } from '@/lib/phone';
import type { Employee } from '../api/hr.api';
import { toDateParam } from './attendance';

/** Select value for "No reporting manager"; saved as `null`. */
export const NO_MANAGER = '__none__';

const text = z.string();
const required = (message: string) => z.string().refine((value) => value.trim() !== '', message);

/** Same rules the Save button enforced before, now shown per field. */
export const employeeFormSchema = z
  .object({
    employeeNumber: text,
    firstName: required('First name is required'),
    middleName: text,
    lastName: required('Last name is required'),
    email: text,
    profileImageUrl: text,
    telephone: z.string().refine(isTenDigitPhone, phoneLengthMessage()),
    paymentMethod: text,
    bankName: text,
    bankAccountName: text,
    bankAccountNumber: text,
    mobileMoneyNumber: text,
    branchId: text,
    locationId: text,
    departmentId: text,
    jobTitleId: text,
    supervisorEmployeeId: text,
    employmentStatus: text,
    employmentType: text,
    confirmationDate: z.date().optional(),
    terminationDate: z.date().optional(),
    terminationReason: text,
    isEditing: z.boolean(),
  })
  .superRefine((values, ctx) => {
    const need = (path: keyof typeof values, message: string) => {
      if (String(values[path] ?? '').trim() === '')
        ctx.addIssue({ code: 'custom', path: [path], message });
    };
    if (!values.isEditing) need('employeeNumber', 'Employee number is required');
    if (values.paymentMethod === 'bank') {
      need('bankName', 'Bank name is required for bank payment');
      need('bankAccountName', 'Account name is required for bank payment');
      need('bankAccountNumber', 'Account number is required for bank payment');
    }
    if (values.paymentMethod === 'mobile_money') {
      need('mobileMoneyNumber', 'Mobile money number is required for mobile money payment');
    }
  });

export type EmployeeFormValues = z.infer<typeof employeeFormSchema>;

export function emptyEmployee(isEditing: boolean): EmployeeFormValues {
  return {
    employeeNumber: '',
    firstName: '',
    middleName: '',
    lastName: '',
    email: '',
    profileImageUrl: '',
    telephone: '',
    paymentMethod: '',
    bankName: '',
    bankAccountName: '',
    bankAccountNumber: '',
    mobileMoneyNumber: '',
    branchId: '',
    locationId: '',
    departmentId: '',
    jobTitleId: '',
    supervisorEmployeeId: NO_MANAGER,
    employmentStatus: String(EmploymentStatus.ACTIVE),
    employmentType: String(EmploymentType.FULL_TIME),
    confirmationDate: undefined,
    terminationDate: undefined,
    terminationReason: '',
    isEditing,
  };
}

const toDate = (value?: string | null) => {
  if (!value) return undefined;
  const date = new Date(`${value.slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.getTime()) ? undefined : date;
};

export function employeeToFormValues(employee: Employee): EmployeeFormValues {
  return {
    ...emptyEmployee(true),
    employeeNumber: employee.employeeNumber ?? '',
    firstName: employee.firstName ?? '',
    middleName: employee.middleName ?? '',
    lastName: employee.lastName ?? '',
    email: employee.email ?? '',
    profileImageUrl: employee.profileImageUrl ?? '',
    telephone: employee.telephone ?? '',
    paymentMethod: employee.paymentMethod ?? '',
    bankName: employee.bankName ?? '',
    bankAccountName: employee.bankAccountName ?? '',
    bankAccountNumber: employee.bankAccountNumber ?? '',
    mobileMoneyNumber: employee.mobileMoneyNumber ?? '',
    branchId: employee.branchId ?? '',
    locationId: employee.locationId ?? '',
    departmentId: employee.departmentId ?? '',
    jobTitleId: employee.jobTitleId ?? '',
    supervisorEmployeeId: employee.supervisorEmployeeId || NO_MANAGER,
    employmentStatus: String(employee.employmentStatus ?? EmploymentStatus.ACTIVE),
    employmentType: String(employee.employmentType ?? EmploymentType.FULL_TIME),
    confirmationDate: toDate(employee.confirmationDate),
    terminationDate: toDate(employee.terminationDate),
    terminationReason: employee.terminationReason ?? '',
  };
}

/** Fields both create and update send, trimmed and with blanks as `null` (as before). */
function sharedPayload(values: EmployeeFormValues) {
  return {
    firstName: values.firstName.trim(),
    middleName: values.middleName.trim() || null,
    lastName: values.lastName.trim(),
    email: values.email.trim() || null,
    telephone: normalizePhoneDigits(values.telephone),
    paymentMethod: values.paymentMethod.trim() || null,
    bankName: values.bankName.trim() || null,
    bankAccountName: values.bankAccountName.trim() || null,
    bankAccountNumber: values.bankAccountNumber.trim() || null,
    mobileMoneyNumber: values.mobileMoneyNumber.trim() || null,
    branchId: values.branchId || null,
    locationId: values.locationId || null,
    departmentId: values.departmentId || null,
    jobTitleId: values.jobTitleId || null,
    supervisorEmployeeId:
      values.supervisorEmployeeId === NO_MANAGER ? null : values.supervisorEmployeeId || null,
    employmentStatus: Number(values.employmentStatus),
    employmentType: Number(values.employmentType),
  };
}

/** Create body: hire date is today; the photo is uploaded after the record exists. */
export function toCreateEmployeePayload(values: EmployeeFormValues, today = new Date()) {
  return {
    employeeNumber: values.employeeNumber.trim(),
    ...sharedPayload(values),
    hireDate: today.toISOString().slice(0, 10),
  };
}

export function toUpdateEmployeePayload(
  values: EmployeeFormValues,
  profileImageUrl: string | null,
) {
  return {
    ...sharedPayload(values),
    profileImageUrl,
    confirmationDate: toDateParam(values.confirmationDate) || null,
    terminationDate: toDateParam(values.terminationDate) || null,
    terminationReason: values.terminationReason.trim() || null,
  };
}
