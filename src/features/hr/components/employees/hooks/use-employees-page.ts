import { useCallback, useMemo, useState } from 'react';
import { useListBranchOptionsQuery } from '@/features/branches/api/branches.api';
import { useServerTable } from '@/shared/datatable';
import { ALL } from '@/shared/layout';
import {
  useListDepartmentOptionsQuery,
  useListEmployeeOptionsQuery,
  useListEmployeesQuery,
  useListJobTitleOptionsQuery,
} from '../../../api/hr.api';

const orUndefined = (value: string) => (value === ALL ? undefined : value);
const toOptions = (items: readonly { id: string; name: string }[]) =>
  items.map((item) => ({ value: item.id, label: item.name }));

/** Employees: server search and paging with branch, department, job title and officer filters. */
export function useEmployeesPage() {
  const [branchId, setBranchId] = useState(ALL);
  const [departmentId, setDepartmentId] = useState(ALL);
  const [jobTitleId, setJobTitleId] = useState(ALL);
  const [reportingOfficerId, setReportingOfficerId] = useState(ALL);

  // Same filter keys the API always received.
  const filters = useMemo(
    () => ({
      branchId: orUndefined(branchId),
      departmentId: orUndefined(departmentId),
      jobTitleId: orUndefined(jobTitleId),
      officerEmployeeId: orUndefined(reportingOfficerId),
    }),
    [branchId, departmentId, jobTitleId, reportingOfficerId],
  );
  const table = useServerTable({ filters });
  const result = useListEmployeesQuery(table.request);
  const { data: reportingEmployees = [] } = useListEmployeeOptionsQuery();
  const { data: departmentOptions = [] } = useListDepartmentOptionsQuery();
  const { data: jobTitleOptions = [] } = useListJobTitleOptionsQuery();
  const { data: branchOptions = [] } = useListBranchOptionsQuery();

  const options = useMemo(
    () => ({
      branches: toOptions(branchOptions),
      departments: toOptions(departmentOptions),
      jobTitles: toOptions(jobTitleOptions),
      officers: reportingEmployees.map((employee) => ({
        value: employee.id,
        label: `${employee.displayName} (${employee.employeeNumber})`,
      })),
    }),
    [branchOptions, departmentOptions, jobTitleOptions, reportingEmployees],
  );
  const reportingTitleById = useMemo(
    () => new Map(jobTitleOptions.map((jobTitle) => [jobTitle.id, jobTitle.name] as const)),
    [jobTitleOptions],
  );

  const { setSearch } = table;
  const reset = useCallback(() => {
    setSearch('');
    setBranchId(ALL);
    setDepartmentId(ALL);
    setJobTitleId(ALL);
    setReportingOfficerId(ALL);
  }, [setSearch]);

  const filtered =
    table.search.trim() !== '' ||
    [branchId, departmentId, jobTitleId, reportingOfficerId].some((value) => value !== ALL);

  return {
    table,
    result,
    branchOptions,
    options,
    reportingTitleById,
    filters: {
      branchId,
      setBranchId,
      departmentId,
      setDepartmentId,
      jobTitleId,
      setJobTitleId,
      reportingOfficerId,
      setReportingOfficerId,
    },
    filtered,
    reset,
  };
}
