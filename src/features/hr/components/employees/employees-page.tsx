import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { PermissionGuard } from '@/components/permissions/permission-guard';
import { Button } from '@/components/ui/button';
import { ServerDataTable, serverListProps, type VxColumnDef } from '@/shared/datatable';
import { FilterBar, FilterSelect, ListPage } from '@/shared/layout';
import { PermissionKeys } from '@/shared/permissions/constants';
import type { Employee } from '../../api/hr.api';
import {
  EmployeeAccountBadge,
  EmployeeActionsCell,
  EmployeeAssignmentCell,
  EmployeeIdentityCell,
  EmployeePositionCell,
} from './employee-table-cells';
import { EmployeesLinkUserDialog } from './employees-link-user-dialog';
import { useEmployeeAccountLink } from './hooks/use-employee-account-link';
import { useEmployeesPage } from './hooks/use-employees-page';

const getRowId = (row: Employee) => row.id;

/** Employees (ERP list template): search, four filters, paging, and linking a user account. */
export function EmployeesPage() {
  const list = useEmployeesPage();
  const accountLink = useEmployeeAccountLink();
  const { filters, options, reportingTitleById } = list;
  const openAccountLink = accountLink.open;

  const columns = useMemo<VxColumnDef<Employee>[]>(
    () => [
      {
        id: 'employee',
        header: 'Employee',
        cell: ({ row }) => <EmployeeIdentityCell employee={row.original} />,
      },
      {
        id: 'position',
        header: 'Position',
        cell: ({ row }) => <EmployeePositionCell employee={row.original} />,
      },
      {
        id: 'assignment',
        header: 'Assignment',
        cell: ({ row }) => {
          const titleId = row.original.reportingOfficerTitleId;
          const reportingTitle = titleId
            ? (reportingTitleById.get(titleId) ?? 'Not assigned')
            : 'Not assigned';
          return <EmployeeAssignmentCell employee={row.original} reportingTitle={reportingTitle} />;
        },
      },
      {
        id: 'account',
        header: 'User account',
        cell: ({ row }) => <EmployeeAccountBadge linked={row.original.hasUserAccount} />,
      },
      {
        id: 'actions',
        header: 'Actions',
        enableHiding: false,
        cell: ({ row }) => (
          <div className="flex justify-end">
            <EmployeeActionsCell employee={row.original} onCreateUser={openAccountLink} />
          </div>
        ),
      },
    ],
    [openAccountLink, reportingTitleById],
  );

  return (
    <ListPage
      title="Employees"
      description="Staff records with their position, branch, reporting officer and user account."
      actions={
        <PermissionGuard permissionKey={PermissionKeys.CanCreateEmployee}>
          <Button asChild>
            <Link to="/hr/employees/new">Add employee</Link>
          </Button>
        </PermissionGuard>
      }
    >
      <ServerDataTable
        label="Employees"
        tableId="hr-employees"
        columns={columns}
        getRowId={getRowId}
        columnToggle
        emptyTitle={list.filtered ? 'No employees match these filters' : 'No employees yet'}
        toolbar={
          <FilterBar
            search={{
              value: list.table.search,
              onChange: list.table.setSearch,
              placeholder: 'Search employees',
            }}
            active={list.filtered}
            onReset={list.reset}
          >
            <FilterSelect
              label="Branch"
              allLabel="All branches"
              value={filters.branchId}
              onChange={filters.setBranchId}
              options={options.branches}
            />
            <FilterSelect
              label="Department"
              allLabel="All departments"
              value={filters.departmentId}
              onChange={filters.setDepartmentId}
              options={options.departments}
            />
            <FilterSelect
              label="Job title"
              allLabel="All job titles"
              value={filters.jobTitleId}
              onChange={filters.setJobTitleId}
              options={options.jobTitles}
            />
            <FilterSelect
              label="Reporting officer"
              allLabel="All reporting officers"
              value={filters.reportingOfficerId}
              onChange={filters.setReportingOfficerId}
              options={options.officers}
              className="w-56"
            />
          </FilterBar>
        }
        {...serverListProps(list.table, list.result, 'Employees could not be loaded.')}
      />
      <EmployeesLinkUserDialog
        open={Boolean(accountLink.employee)}
        employee={accountLink.employee}
        roleOptions={accountLink.roleOptions}
        branchOptions={list.branchOptions}
        locationOptions={accountLink.locationOptions}
        userRoleId={accountLink.roleId}
        userBranchId={accountLink.branchId}
        userLocationId={accountLink.locationId}
        onUserRoleIdChange={accountLink.setRoleId}
        onUserBranchIdChange={accountLink.changeBranch}
        onUserLocationIdChange={accountLink.setLocationId}
        isSubmitting={accountLink.isSubmitting}
        onOpenChange={(open) => !open && accountLink.close()}
        onClose={accountLink.close}
        onSubmit={accountLink.submit}
      />
    </ListPage>
  );
}
