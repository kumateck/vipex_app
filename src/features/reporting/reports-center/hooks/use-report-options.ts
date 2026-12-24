import { useMemo } from 'react';
import { useListBranchOptionsQuery } from '@/features/branches';
import { useListCustomersQuery } from '@/features/customers/api';
import { useListDepartmentOptionsQuery, useListEmployeeOptionsQuery } from '@/features/hr';
import { useListPayrollCyclesQuery } from '@/features/payroll';
import { useListDeliveryPerformanceOptionsQuery } from '../../api/reporting.api';
import type { ReportOptions } from '../types/reports-center.types';

/** Choices for the report parameters (branches, people, cycles), as `{ id, name }`. */
export function useReportOptions(delivery: boolean): ReportOptions {
  const skip = { skip: delivery };
  const { data: branchOptions = [] } = useListBranchOptionsQuery(undefined, skip);
  const { data: departmentOptions = [] } = useListDepartmentOptionsQuery(undefined, skip);
  const { data: employeeOptions = [] } = useListEmployeeOptionsQuery(undefined, skip);
  const { data: payrollCyclesData } = useListPayrollCyclesQuery({ pageSize: 100 }, skip);
  const { data: customersData } = useListCustomersQuery({ pageSize: 100 }, skip);
  const { currentData, isFetching, isError, refetch } = useListDeliveryPerformanceOptionsQuery(
    undefined,
    { skip: !delivery },
  );

  return useMemo(() => {
    if (delivery) {
      return {
        branches: currentData?.branches ?? [],
        riders: currentData?.riders ?? [],
        deliveryCashiers: currentData?.deliveryCashiers ?? [],
        deliveryOptionsLoading: isFetching,
        retryDeliveryOptions: isError ? refetch : undefined,
        departments: [],
        employees: [],
        payrollCycles: [],
        customers: [],
      };
    }
    return {
      branches: branchOptions.map((item) => ({ id: item.id, name: item.name })),
      departments: departmentOptions.map((item) => ({ id: item.id, name: item.name })),
      employees: employeeOptions.map((item) => ({ id: item.id, name: item.displayName })),
      payrollCycles: (payrollCyclesData?.data ?? []).map((item) => ({
        id: item.id,
        name: item.name,
      })),
      customers: (customersData?.data ?? []).map((item) => ({ id: item.id, name: item.fullname })),
      riders: [],
      deliveryCashiers: [],
    };
  }, [
    branchOptions,
    customersData,
    departmentOptions,
    employeeOptions,
    payrollCyclesData,
    delivery,
    currentData,
    isFetching,
    isError,
    refetch,
  ]);
}
