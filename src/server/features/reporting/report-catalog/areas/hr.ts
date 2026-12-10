import { sql, type SQL } from 'drizzle-orm';
import { EmploymentStatus } from '@/db/schemas/enums';
import { PermissionKeys } from '@/shared/permissions/constants';
import { branchIs, day, equalsIf, within } from '../sql';
import type { CatalogReportDefinition, CatalogScope } from '../types';

/** One row per employee with assignment, contact and lifecycle dates. */
function employeeRows(scope: CatalogScope, extraWhere: SQL = sql``) {
  return sql`
    SELECT e.id, e.employee_number AS "employeeNumber", e.display_name AS "name",
      e.email, e.telephone, e.alternate_phone AS "alternatePhone",
      e.employment_status::int AS "status", e.employment_type::int AS "type",
      ${day(sql`e.hire_date`)} AS "hireDate",
      ${day(sql`e.confirmation_date`)} AS "confirmationDate",
      ${day(sql`e.termination_date`)} AS "terminationDate",
      e.termination_reason AS "terminationReason",
      b.name AS "branchName", l.name AS "locationName",
      d.name AS "departmentName", j.name AS "jobTitleName",
      s.id AS "supervisorId", s.display_name AS "supervisorName",
      s.employee_number AS "supervisorNumber", e.has_user_account AS "hasUserAccount"
    FROM employees e
    LEFT JOIN branches b ON b.id = e.branch_id
    LEFT JOIN locations l ON l.id = e.location_id
    LEFT JOIN departments d ON d.id = e.department_id
    LEFT JOIN job_titles j ON j.id = e.job_title_id
    LEFT JOIN employees s ON s.id = coalesce(e.officer_employee_id, e.manager_employee_id)
    WHERE e.company_id = ${scope.companyId} AND e.is_deleted = false
      ${branchIs(sql`e.branch_id`, scope)}
      ${equalsIf(sql`e.department_id`, scope.departmentId)}
      ${extraWhere}
    ORDER BY e.display_name, e.id`;
}

/** Full profile of one employee. Bank account numbers show only their last four digits. */
function employeeProfile(scope: CatalogScope) {
  return sql`
    SELECT e.id, e.employee_number AS "employeeNumber", e.display_name AS "name",
      e.first_name AS "firstName", e.middle_name AS "middleName", e.last_name AS "lastName",
      e.email, e.telephone, e.alternate_phone AS "alternatePhone",
      ${day(sql`e.date_of_birth`)} AS "dateOfBirth", e.gender::int AS "gender",
      e.marital_status AS "maritalStatus", e.address, e.city, e.country,
      e.emergency_contact_name AS "emergencyContactName",
      e.emergency_contact_phone AS "emergencyContactPhone",
      e.national_id_number AS "nationalIdNumber", e.tax_id AS "taxId",
      e.ssnit_number AS "ssnitNumber", e.payment_method AS "paymentMethod",
      e.bank_name AS "bankName",
      CASE WHEN e.bank_account_number IS NULL THEN NULL
        ELSE '****' || right(e.bank_account_number, 4) END AS "bankAccountLast4",
      e.mobile_money_number AS "mobileMoneyNumber",
      e.employment_status::int AS "status", e.employment_type::int AS "type",
      ${day(sql`e.hire_date`)} AS "hireDate",
      ${day(sql`e.confirmation_date`)} AS "confirmationDate",
      ${day(sql`e.termination_date`)} AS "terminationDate",
      e.termination_reason AS "terminationReason",
      b.name AS "branchName", l.name AS "locationName",
      d.name AS "departmentName", j.name AS "jobTitleName",
      s.display_name AS "supervisorName", e.has_user_account AS "hasUserAccount"
    FROM employees e
    LEFT JOIN branches b ON b.id = e.branch_id
    LEFT JOIN locations l ON l.id = e.location_id
    LEFT JOIN departments d ON d.id = e.department_id
    LEFT JOIN job_titles j ON j.id = e.job_title_id
    LEFT JOIN employees s ON s.id = coalesce(e.officer_employee_id, e.manager_employee_id)
    WHERE e.company_id = ${scope.companyId} AND e.is_deleted = false
      AND e.id = ${scope.employeeId} ${branchIs(sql`e.branch_id`, scope)}`;
}

const hr = (
  key: string,
  summary: string,
  permission: string,
  query: CatalogReportDefinition['query'],
  extra: Partial<CatalogReportDefinition> = {},
): CatalogReportDefinition => ({ key, summary, permission, module: 'hr', query, ...extra });

export const HR_CATALOG_REPORTS: CatalogReportDefinition[] = [
  hr(
    'hr-by-department',
    'Employees by department',
    PermissionKeys.CanViewReportHrByDepartment,
    (s) => employeeRows(s),
  ),
  hr('hr-by-job-title', 'Employees by job title', PermissionKeys.CanViewReportHrByJobTitle, (s) =>
    employeeRows(s),
  ),
  hr(
    'hr-by-status',
    'Employees by employment status',
    PermissionKeys.CanViewReportHrByStatus,
    (s) => employeeRows(s),
  ),
  hr('hr-contact-list', 'Employee contact list', PermissionKeys.CanViewReportHrContactList, (s) =>
    employeeRows(s),
  ),
  hr('hr-hierarchy', 'Manager and subordinate list', PermissionKeys.CanViewReportHrHierarchy, (s) =>
    employeeRows(s),
  ),
  hr(
    'hr-new-hires',
    'Employees hired in a date range',
    PermissionKeys.CanViewReportHrNewHires,
    (s) => employeeRows(s, within(sql`e.hire_date`, s)),
    { dated: true },
  ),
  hr(
    'hr-confirmed',
    'Employees confirmed in a date range',
    PermissionKeys.CanViewReportHrConfirmed,
    (s) => employeeRows(s, within(sql`e.confirmation_date`, s)),
    { dated: true },
  ),
  hr(
    'hr-terminated',
    'Employees who resigned or were terminated in a date range',
    PermissionKeys.CanViewReportHrTerminated,
    (s) =>
      employeeRows(
        s,
        sql` AND e.employment_status IN (${EmploymentStatus.RESIGNED}, ${EmploymentStatus.TERMINATED})${within(sql`e.termination_date`, s)}`,
      ),
    { dated: true },
  ),
  hr(
    'hr-profile-sheet',
    'Employee profile sheet',
    PermissionKeys.CanViewReportHrProfileSheet,
    employeeProfile,
    {
      required: ['employeeId'],
    },
  ),
];
