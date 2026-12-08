import { api } from '@/services/api';
import type {
  CustomerPerformanceBranch,
  CustomerPerformanceQuery,
  CustomerPerformanceReport,
  CustomerOverdueQuery,
  CustomerOverdueReport,
  InactiveCustomerQuery,
  InactiveCustomersReport,
} from '@/shared/reporting';

const customerPerformanceApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getCustomerPerformanceBranches: builder.query<CustomerPerformanceBranch[], void>({
      query: () => '/reports/customer-performance/branches',
    }),
    getCustomerPerformance: builder.query<CustomerPerformanceReport, CustomerPerformanceQuery>({
      query: (params) => ({ url: '/reports/customer-performance', params }),
    }),
    getInactiveCustomerBranches: builder.query<CustomerPerformanceBranch[], void>({
      query: () => '/reports/inactive-customers/branches',
    }),
    getInactiveCustomers: builder.query<InactiveCustomersReport, InactiveCustomerQuery>({
      query: (params) => ({ url: '/reports/inactive-customers', params }),
    }),
    getCustomerOverdue: builder.query<CustomerOverdueReport, CustomerOverdueQuery>({
      query: (params) => ({ url: '/reports/customer-overdue', params }),
    }),
  }),
});

export const {
  useGetCustomerPerformanceBranchesQuery,
  useLazyGetCustomerPerformanceQuery,
  useGetInactiveCustomerBranchesQuery,
  useLazyGetInactiveCustomersQuery,
  useLazyGetCustomerOverdueQuery,
} = customerPerformanceApi;
