import { useMemo } from 'react';
import { useListBranchOptionsQuery } from '@/features/branches';
import { useListCustomersQuery } from '@/features/customers/api';
import { useListDepartmentOptionsQuery, useListEmployeeOptionsQuery } from '@/features/hr';
import { useListPayrollCyclesQuery } from '@/features/payroll';
import { useListUserOptionsQuery } from '@/features/users/api/users.api';
import type { ReportOptions } from '../types/reports-center.types';

/** Choices for the report parameters (branches, people, cycles), as `{ id, name }`. */
export function useReportOptions(canDeliveryPerformance: boolean): ReportOptions {
  const { data: branchOptions = [] } = useListBranchOptionsQuery();
  const { data: departmentOptions = [] } = useListDepartmentOptionsQuery();
  const { data: employeeOptions = [] } = useListEmployeeOptionsQuery();
  const { data: payrollCyclesData } = useListPayrollCyclesQuery({ pageSize: 100 });
  const { data: customersData } = useListCustomersQuery({ pageSize: 100 });
  const { data: riderOptions = [] } = useListUserOptionsQuery(
    { status: 1 },
    { skip: !canDeliveryPerformance },
  );

  return useMemo(
    () => ({
      branches: branchOptions.map((item) => ({ id: item.id, name: item.name })),
      departments: departmentOptions.map((item) => ({ id: item.id, name: item.name })),
      employees: employeeOptions.map((item) => ({ id: item.id, name: item.displayName })),
      payrollCycles: (payrollCyclesData?.data ?? []).map((item) => ({
        id: item.id,
        name: item.name,
      })),
      customers: (customersData?.data ?? []).map((item) => ({ id: item.id, name: item.fullname })),
      riders: riderOptions.map((item) => ({ id: item.id, name: item.fullname })),
    }),
    [
      branchOptions,
      customersData,
      departmentOptions,
      employeeOptions,
      payrollCyclesData,
      riderOptions,
    ],
  );
}
