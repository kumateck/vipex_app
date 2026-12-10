import { PermissionKeys } from '@/shared/permissions/constants';
import { Gender } from '@/db/schemas/enums';
import { EMPLOYMENT_STATUS_LABELS, EMPLOYMENT_TYPE_LABELS } from '../utils/report-labels';
import { defineCatalogReport } from './catalog.types';
import { date, label, section, text, yesNo } from './catalog-table';

/** Row of the profile sheet (server: `areas/hr.ts`, `employeeProfile`). */
interface HrProfileRow {
  employeeNumber: string;
  name: string;
  firstName: string;
  middleName: string | null;
  lastName: string;
  email: string | null;
  telephone: string | null;
  alternatePhone: string | null;
  dateOfBirth: string | null;
  gender: number | null;
  maritalStatus: string | null;
  address: string | null;
  city: string | null;
  country: string | null;
  emergencyContactName: string | null;
  emergencyContactPhone: string | null;
  nationalIdNumber: string | null;
  taxId: string | null;
  ssnitNumber: string | null;
  paymentMethod: string | null;
  bankName: string | null;
  bankAccountLast4: string | null;
  mobileMoneyNumber: string | null;
  status: number;
  type: number;
  hireDate: string | null;
  confirmationDate: string | null;
  terminationDate: string | null;
  terminationReason: string | null;
  branchName: string | null;
  locationName: string | null;
  departmentName: string | null;
  jobTitleName: string | null;
  supervisorName: string | null;
  hasUserAccount: boolean;
}

const GENDER_LABELS: Record<number, string> = {
  [Gender.MALE]: 'Male',
  [Gender.FEMALE]: 'Female',
  [Gender.OTHER]: 'Other',
  [Gender.UNSPECIFIED]: 'Not stated',
};

type Field = readonly [string, string];
const fields = (heading: string, items: Field[]) =>
  section(heading, items, [
    ['Field', ([name]) => name],
    ['Value', ([, value]) => value],
  ]);

export const HR_PROFILE_CATALOG = [
  defineCatalogReport<HrProfileRow>({
    key: 'hr-profile-sheet',
    label: 'Employee Profile Sheet',
    description: 'Personal, employment, contact and payment details of one employee.',
    permission: PermissionKeys.CanViewReportHrProfileSheet,
    filters: [{ kind: 'employee' }],
    required: ['employeeId'],
    build: (rows) => {
      const e = rows[0];
      if (!e) return { summary: [], sections: [] };
      return {
        summary: [
          { label: 'Employee', value: `${e.name} (${e.employeeNumber})` },
          { label: 'Status', value: label(EMPLOYMENT_STATUS_LABELS, e.status) },
          { label: 'Hired', value: date(e.hireDate) },
        ],
        sections: [
          fields('Personal', [
            ['First name', e.firstName],
            ['Middle name', text(e.middleName)],
            ['Last name', e.lastName],
            ['Date of birth', date(e.dateOfBirth)],
            ['Gender', e.gender === null ? '-' : label(GENDER_LABELS, e.gender)],
            ['Marital status', text(e.maritalStatus)],
          ]),
          fields('Employment', [
            ['Employee #', e.employeeNumber],
            ['Job title', text(e.jobTitleName)],
            ['Department', text(e.departmentName)],
            ['Branch', text(e.branchName)],
            ['Location', text(e.locationName)],
            ['Reports to', text(e.supervisorName)],
            ['Status', label(EMPLOYMENT_STATUS_LABELS, e.status)],
            ['Type', label(EMPLOYMENT_TYPE_LABELS, e.type)],
            ['Hire date', date(e.hireDate)],
            ['Confirmation date', date(e.confirmationDate)],
            ['Exit date', date(e.terminationDate)],
            ['Exit reason', text(e.terminationReason)],
            ['User account', yesNo(e.hasUserAccount)],
          ]),
          fields('Contact', [
            ['Phone', text(e.telephone)],
            ['Alternate phone', text(e.alternatePhone)],
            ['Email', text(e.email)],
            ['Address', text(e.address)],
            ['City', text(e.city)],
            ['Country', text(e.country)],
            ['Emergency contact', text(e.emergencyContactName)],
            ['Emergency phone', text(e.emergencyContactPhone)],
          ]),
          fields('Statutory and payment', [
            ['National ID', text(e.nationalIdNumber)],
            ['Tax ID', text(e.taxId)],
            ['SSNIT number', text(e.ssnitNumber)],
            ['Payment method', text(e.paymentMethod)],
            ['Bank', text(e.bankName)],
            ['Bank account', text(e.bankAccountLast4)],
            ['Mobile money', text(e.mobileMoneyNumber)],
          ]),
        ],
      };
    },
    emptyMessage: 'The selected employee was not found in your branch.',
  }),
];
