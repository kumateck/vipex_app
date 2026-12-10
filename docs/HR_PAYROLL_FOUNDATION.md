# HR and Payroll Foundation

## Overview

The HR and Payroll implementation is designed as company-scoped modules that can be enabled or disabled independently.

- `hr` manages departments, job titles, employees, attendance, and employee-to-user linkage.
- `payroll` manages payroll groups, payroll cycles, payroll runs, and payslip scaffolding.
- `payroll` manages payroll groups, earning and deduction types, employee compensation, payroll cycles, payroll runs, and payslips.
- `payroll` depends on `hr`.

## Module Enablement

Company module access is controlled through:

- `module_catalog`
- `company_modules`

Backend access requires:

1. authentication
2. permission grant
3. module enabled for the company

The shared route guard is implemented in:

- `src/server/plugins/auth.ts`

Routes:

- `GET /v1/company-modules`
- `PUT /v1/company-modules/:moduleCode`

Dependency rule:

- `payroll` cannot be enabled unless `hr` is enabled.

## HR Data Model

Core tables:

- `departments`
- `job_titles`
- `employees`
- `employee_job_assignments`
- `employee_documents`
- `attendance_records`
- `leave_types`
- `leave_requests`

Important modeling decisions:

- `users` remains the authentication/access entity.
- `employees` is the HR master record.
- `users.employee_id` links a login account to an employee when needed.
- An employee can exist without a user account.
- Leave requests track manager approval separately from final HR approval.

Implemented HR routes:

- `GET /v1/hr/departments/options`
- `GET /v1/hr/departments`
- `POST /v1/hr/departments`
- `PATCH /v1/hr/departments/:id`
- `GET /v1/hr/job-titles/options`
- `GET /v1/hr/job-titles`
- `POST /v1/hr/job-titles`
- `PATCH /v1/hr/job-titles/:id`
- `GET /v1/hr/employees`
- `POST /v1/hr/employees`
- `GET /v1/hr/employees/:id`
- `PATCH /v1/hr/employees/:id`
- `POST /v1/hr/employees/:id/create-user`
- `POST /v1/hr/attendance/check-in`
- `POST /v1/hr/attendance/check-out`
- `GET /v1/hr/attendance`
- `GET /v1/hr/leave-types/options`
- `GET /v1/hr/leave-types`
- `POST /v1/hr/leave-types`
- `GET /v1/hr/leave-requests`
- `POST /v1/hr/leave-requests`
- `POST /v1/hr/leave-requests/:id/manager-approve`
- `POST /v1/hr/leave-requests/:id/manager-reject`
- `POST /v1/hr/leave-requests/:id/approve`
- `POST /v1/hr/leave-requests/:id/reject`

## Payroll Data Model

Core tables:

- `payroll_groups`
- `earning_types`
- `deduction_types`
- `employee_compensation`
- `employee_compensation_items`
- `payroll_periods`
- `payroll_overtime_entries`
- `payroll_manual_adjustments`
- `payroll_runs`
- `payroll_run_employees`
- `payroll_run_items`
- `payslips`

Important modeling decisions:

- Payroll uses separate transactional tables.
- Payroll cycles and runs are independent from live employee records.
- Payroll runs snapshot employee and compensation data into run tables before approval.
- Payslips are generated as part of the payroll run.
- Employee payment settlement data is stored on the employee record for bank export.
- Statutory deductions are generated from the compensation tax profile using active tax components.
- Approved payroll can be journalized into accounting when the accounting module is enabled and seeded.
- Overtime and manual adjustments track manager approval separately from payroll cycle approval.

Implemented payroll routes:

- `GET /v1/payroll/groups`
- `POST /v1/payroll/groups`
- `PATCH /v1/payroll/groups/:id`
- `GET /v1/payroll/earning-types`
- `POST /v1/payroll/earning-types`
- `PATCH /v1/payroll/earning-types/:id`
- `GET /v1/payroll/deduction-types`
- `POST /v1/payroll/deduction-types`
- `PATCH /v1/payroll/deduction-types/:id`
- `GET /v1/payroll/compensation`
- `GET /v1/payroll/compensation/:employeeId`
- `PUT /v1/payroll/compensation/:employeeId`
- `GET /v1/payroll/cycles`
- `POST /v1/payroll/cycles`
- `GET /v1/payroll/cycles/:id/overtime`
- `POST /v1/payroll/cycles/:id/overtime`
- `POST /v1/payroll/cycles/:id/overtime/:entryId/approve`
- `POST /v1/payroll/cycles/:id/overtime/:entryId/reject`
- `GET /v1/payroll/cycles/:id/adjustments`
- `POST /v1/payroll/cycles/:id/adjustments`
- `POST /v1/payroll/cycles/:id/adjustments/:entryId/approve`
- `POST /v1/payroll/cycles/:id/adjustments/:entryId/reject`
- `POST /v1/payroll/cycles/:id/run`
- `POST /v1/payroll/cycles/:id/approve`
- `POST /v1/payroll/cycles/:id/reopen`
- `POST /v1/payroll/cycles/:id/reverse`
- `GET /v1/payroll/cycles/:id/bank-export`
- `POST /v1/payroll/cycles/:id/journalize`
- `GET /v1/payroll/cycles/:id/payslips`
- `GET /v1/payroll/payslips/:id`

## Frontend Surfaces

Basic admin pages were added for:

- `/settings/modules`
- `/hr/departments`
- `/hr/job-titles`
- `/hr/employees`
- `/hr/attendance`
- `/hr/leave`
- `/payroll/compensation`
- `/payroll/groups`
- `/payroll/cycles`
- `/payroll/inputs`

Implemented workflow coverage:

- employee create and edit
- employee settlement capture during create and edit
- create user from employee
- attendance listing and manual check-in/check-out
- leave type setup
- leave request creation and approval
- manager approval for leave requests tied to the employee's assigned manager
- leave request audit history in the UI
- earning type setup
- deduction type setup
- employee compensation assignment
- tax profile selection during compensation setup
- compensation form prefill from the employee's current active record
- payroll cycle creation
- payroll run execution
- payslip listing per cycle
- payslip detail and printable payslip view
- bank export generation from payroll run results
- payroll journal posting into accounting
- payroll journal reversal
- payroll reopen flow for non-posted cycles
- tax-profile-driven statutory deductions during payroll run
- overtime entries per payroll cycle
- manual earning and deduction adjustments per payroll cycle
- manager approval for payroll overtime and manual adjustments tied to the employee's assigned manager
- overtime and manual adjustments included in payroll run snapshots and payslips
- attendance-adjusted base pay for daily and hourly employees during payroll run
- approved paid leave counted in daily payroll base-pay calculation
- payroll run audit history visible from the payroll cycles screen

Settlement validation rules:

- `bank` payment method requires bank name, account name, and account number
- `mobile_money` payment method requires mobile money number
- allowed payment methods are `cash`, `bank`, and `mobile_money`

Approval workflow rules:

- leave requests for employees without a manager are auto-manager-approved
- final leave approval requires manager approval first when a manager is assigned
- manager rejection closes the leave request as rejected
- payroll overtime and manual adjustments for employees without a manager are auto-approved
- payroll runs include only manager-approved overtime and manager-approved manual adjustments
- manager approval checks use the logged-in user's linked `employeeId`

Payroll accounting posting rule:

- Dr `5190 Compensation`
- Cr `2100 Accrued Expenses`

Current accounting integration notes:

- payroll journal posting requires the accounting module to be enabled for the company
- payroll journal posting requires seeded accounting chart accounts
- journal posting is only allowed after payroll approval
- reversal is only allowed after payroll journal posting
- posted payroll must be reversed before it can be reopened
- overtime and manual adjustments are blocked once a cycle is approved or posted

## Page behaviour (ERP layout, Wave 4)

All HR and payroll screens use the shared page templates ([PAGE_LAYOUTS.md](PAGE_LAYOUTS.md)) and tables ([DATATABLE.md](DATATABLE.md)). Every page has:

- a title and a one-line description;
- an in-page error with Retry when a list fails to load (before, the page showed a toast and looked empty);
- empty states and column menus;
- status badges.

Endpoints, request bodies, permissions and approval rules are unchanged except where noted below.

| Page                                                 | Behaviour now                                                                                                                                                                                                                                                                                                                                                                                      | Before                                                                                    |
| ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Departments, Job titles, Leave types, Payroll groups | Server paging (20 per page, size selectable) and server search on name. They still list active records only.                                                                                                                                                                                                                                                                                       | First page only (default size; leave types first 100). No search.                         |
| Employees                                            | Same four filters (branch, department, job title, reporting officer) plus search, now as filter dropdowns. Search waits 300 ms after typing.                                                                                                                                                                                                                                                       | 3-second search delay; hand-built pager                                                   |
| Attendance                                           | Employee, branch and date range filters, with server paging. Check in and Check out sit in the header and now toast success or the server's error. Clearing the date range shows "Choose a date range" instead of sending an invalid request.                                                                                                                                                      | First 100 rows. Failures were unhandled.                                                  |
| Leave requests                                       | Server paging over all requests; same row actions and request/edit dialog                                                                                                                                                                                                                                                                                                                          | First 100 rows                                                                            |
| Leave history                                        | Same filters (employee, type, status, dates) with server paging; History opens the audit trail below                                                                                                                                                                                                                                                                                               | First 20 rows, no paging                                                                  |
| Payroll cycles                                       | Client search on cycle or group name. **Approve, Journalize, Reverse and Reopen now ask for confirmation** (naming the cycle and what will happen). Run does not ask. Enabled/disabled rules are unchanged: run and approve while status < Approved; journalize only when Approved; reverse only with a journal; reopen unless Posted.                                                             | No confirmation                                                                           |
| Payroll inputs                                       | The cycle picker is the shared searchable select and shows the cycle from `?cycleId=`. Overtime and manual adjustments are tables with error states.                                                                                                                                                                                                                                               | Native `<select>`, showed blank when opened from a cycle link                             |
| Payroll compensation                                 | Earning and deduction types and employee compensation as tables. Employee compensation has a search. **Base pay is shown as money** (pesewas ÷ 100, for example `GH₵3,500.00`).                                                                                                                                                                                                                    | Showed raw pesewas (`350000 GHS`)                                                         |
| Payslip detail                                       | Detail template: back link, Issued / Not issued badge, pay summary (net, gross, deductions, base), employee and period, and earnings and deductions tables. **The printed payslip escapes names and codes** (no HTML injection from employee or item names). Print layout unchanged.                                                                                                               | 319-line page; unescaped print HTML                                                       |
| Employee create/edit                                 | Shared form builder ([FORMS.md](FORMS.md)) in sections: Personal details, Payment, Placement and employment, and on edit Confirmation and termination. Each rule shows under its field. Leaving with unsaved changes asks first. The photo upload and the request bodies are unchanged. **Confirmation and termination fields now show on edit only**, because the create request never sent them. | One long form; Save stayed disabled with no reason; dates on create were silently dropped |

Validation rules on the employee form:

- **Employee number:** required on create, read-only on edit.
- **First and last name:** required.
- **Telephone:** exactly 10 digits; only digits can be typed.
- **Bank payment:** bank name, account name and account number are required.
- **Mobile money payment:** the number is required.
- **Other payment fields:** disabled unless their method is chosen.
- **Location:** disabled until a branch is chosen; choosing another branch clears it.

### Grouped columns and payslips (2026-12-08)

- Grouped cells: Employees (Employee: photo, name, staff no., email; Position; Assignment), Leave requests and history (Leave: type, mode; Period: from, to, days; Status: status, manager), Attendance (Employee; Time: in, out, worked), Departments, Job titles, Leave types, Payroll cycles (Cycle, Period, Status), Groups, Compensation, Manual adjustments and Overtime (Employee, Adjustment or Overtime, Approval).
- **Payslips tab** (payroll cycles): shared table with paging, sorting and an error with Retry. The cycle picker is the shared select. Export bank CSV is unchanged (same columns and file name) and stays disabled until the cycle has export rows. Before: hand-built table, native select.
- The old combined leave page (`LeavePage`, leave types and requests on one screen) had no route and was removed. Leave types, leave requests and leave history pages cover it.

### QA scenarios (HR and payroll pages)

1. Departments, Job titles, Leave types, Payroll groups: search for part of a name. Results come from the server, and paging appears past 20 records. With the backend stopped, the page shows an error with Retry.
2. Employees: combine search with each filter. Reset clears everything. "Create user" still opens the link dialog.
3. Attendance: choose an employee, click Check in and see a success toast. Check in again for the same day and see the server's error toast. Clear the date range and see "Choose a date range".
4. Leave requests: request leave, edit it, and run the manager and HR approve/reject flows. The same buttons are enabled for the same users as before.
5. Leave history: filter by status and dates, then click History and see the audit trail below.
6. Payroll cycles: Approve shows a confirmation; Cancel does nothing. Journalize, Reverse and Reopen each confirm before calling the API. Run runs immediately. Inputs opens `/payroll/inputs?cycleId=…` with that cycle selected.
7. Payroll compensation: an employee on base pay 350000 pesewas shows GH₵3,500.00.
8. Payslip: open a payslip from a cycle. Check the summary amounts against the payslips tab, print it, and confirm the printed layout is unchanged.
9. Employee form: save an empty form and see the inline errors. Choose Bank and see the three bank errors. On edit, change the branch and the location clears. Leave mid-edit and see the prompt.
10. Payslips tab: choose a cycle, see its payslips with paging; Open goes to the payslip; Export bank CSV downloads the same file as before. With no cycle chosen the table says "Select a cycle".

## Setup Notes

Apply the migration:

```bash
bun run migrate
```

Seed initial module state for an existing environment that already has users:

```bash
bun run seed:init
```

For a brand-new database with no users yet, use:

```bash
bun run seed:bootstrap
```

Default seed behavior:

- existing core operational modules are enabled
- `hr` is seeded disabled
- `payroll` is seeded disabled

## Known Gaps

The current implementation still does not include:

- advanced statutory tax and pension calculations
- bank file formats for specific banks
- payslip delivery workflow beyond generation/detail/printing
