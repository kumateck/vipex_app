import { EmploymentStatus, EmploymentType } from '@/db/schemas/enums';
import { PHONE_DIGITS, limitPhoneDigits } from '@/lib/phone';
import type { FormFieldConfig, SelectOption } from '@/shared/forms';
import { NO_MANAGER, type EmployeeFormValues } from './employee-form';

type Field = FormFieldConfig<EmployeeFormValues>;

const STATUS_OPTIONS: SelectOption[] = [
  { value: String(EmploymentStatus.ACTIVE), label: 'Active' },
  { value: String(EmploymentStatus.PROBATION), label: 'Probation' },
  { value: String(EmploymentStatus.SUSPENDED), label: 'Suspended' },
  { value: String(EmploymentStatus.RESIGNED), label: 'Resigned' },
  { value: String(EmploymentStatus.TERMINATED), label: 'Terminated' },
  { value: String(EmploymentStatus.INACTIVE), label: 'Inactive' },
];

const TYPE_OPTIONS: SelectOption[] = [
  { value: String(EmploymentType.FULL_TIME), label: 'Full-time' },
  { value: String(EmploymentType.PART_TIME), label: 'Part-time' },
  { value: String(EmploymentType.CONTRACT), label: 'Contract' },
  { value: String(EmploymentType.INTERN), label: 'Intern' },
  { value: String(EmploymentType.CASUAL), label: 'Casual' },
];

const PAYMENT_OPTIONS: SelectOption[] = [
  { value: 'cash', label: 'Cash' },
  { value: 'bank', label: 'Bank' },
  { value: 'mobile_money', label: 'Mobile Money' },
];

export const PERSONAL_FIELDS: Field[] = [
  {
    type: 'text',
    name: 'employeeNumber',
    label: 'Employee number',
    required: true,
    readOnlyIn: ['edit'],
  },
  { type: 'text', name: 'firstName', label: 'First name', required: true },
  { type: 'text', name: 'middleName', label: 'Middle name' },
  { type: 'text', name: 'lastName', label: 'Last name', required: true },
  { type: 'email', name: 'email', label: 'Email', autoComplete: 'email' },
  {
    type: 'tel',
    name: 'telephone',
    label: 'Telephone',
    required: true,
    inputMode: 'numeric',
    autoComplete: 'tel',
    maxLength: PHONE_DIGITS,
    placeholder: '0240000000',
    normalize: limitPhoneDigits,
  },
];

const notMethod = (method: string) => (values: EmployeeFormValues) =>
  values.paymentMethod !== method;

export const PAYMENT_FIELDS: Field[] = [
  {
    type: 'select',
    name: 'paymentMethod',
    label: 'Payment method',
    options: PAYMENT_OPTIONS,
    placeholder: 'Payment method',
  },
  { type: 'text', name: 'bankName', label: 'Bank name', disabledWhen: notMethod('bank') },
  { type: 'text', name: 'bankAccountName', label: 'Account name', disabledWhen: notMethod('bank') },
  {
    type: 'text',
    name: 'bankAccountNumber',
    label: 'Account number',
    disabledWhen: notMethod('bank'),
  },
  {
    type: 'text',
    name: 'mobileMoneyNumber',
    label: 'Mobile money number',
    disabledWhen: notMethod('mobile_money'),
  },
];

export interface PlacementOptions {
  branches: SelectOption[];
  locations: SelectOption[];
  departments: SelectOption[];
  jobTitles: SelectOption[];
  managers: SelectOption[];
}

export function placementFields(options: PlacementOptions): Field[] {
  return [
    {
      type: 'select',
      name: 'branchId',
      label: 'Branch',
      options: options.branches,
      placeholder: 'Branch',
      searchable: true,
    },
    {
      type: 'select',
      name: 'locationId',
      label: 'Location',
      options: options.locations,
      placeholder: 'Location',
      searchable: true,
      disabledWhen: (values) => !values.branchId,
    },
    {
      type: 'select',
      name: 'departmentId',
      label: 'Department',
      options: options.departments,
      placeholder: 'Department',
      searchable: true,
    },
    {
      type: 'select',
      name: 'jobTitleId',
      label: 'Job title',
      options: options.jobTitles,
      placeholder: 'Job title',
      searchable: true,
    },
    {
      type: 'select',
      name: 'supervisorEmployeeId',
      label: 'Reporting manager',
      options: [{ value: NO_MANAGER, label: 'No reporting manager' }, ...options.managers],
      searchable: true,
    },
    { type: 'select', name: 'employmentStatus', label: 'Status', options: STATUS_OPTIONS },
    { type: 'select', name: 'employmentType', label: 'Employment type', options: TYPE_OPTIONS },
  ];
}

/** Edit only: the create request has never sent these. */
export const EMPLOYMENT_DATE_FIELDS: Field[] = [
  {
    type: 'date',
    name: 'confirmationDate',
    label: 'Confirmation date',
    placeholder: 'Select confirmation date',
  },
  {
    type: 'date',
    name: 'terminationDate',
    label: 'Termination date',
    placeholder: 'Select termination date',
  },
  { type: 'text', name: 'terminationReason', label: 'Termination reason', span: 'full' },
];
