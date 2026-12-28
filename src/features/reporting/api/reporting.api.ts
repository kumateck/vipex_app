import { peopleReportsApi } from './people-reports';
export type * from './types';
import type {
  DailyCashConfirmationReport,
  ExpenseByCategoryReport,
  DeliveryPerformanceOptions,
  DeliveryPerformanceReport,
  ParcelStatusSummaryReport,
  StickerPrintUsageReport,
  ShiftRevenueReport,
  DailyCashierSalesReport,
  DailyCashierSalesCashierOption,
  DailyCashierSalesOptions,
  BranchProfitabilityReport,
  CreditExposureReport,
  CustomerCreditAgingDetailReport,
  ToBePaidOutstandingReport,
  ToBePaidCollectionsReconciliationReport,
  StorageWaiverFinancialReport,
} from './types';

export const reportingApi = peopleReportsApi.injectEndpoints({
  endpoints: (builder) => ({
    getDailyCashConfirmationReport: builder.query<
      DailyCashConfirmationReport,
      {
        branchId?: string | null;
        from: string;
        to: string;
        status?: number | null;
      }
    >({
      query: (params) => ({
        url: '/reports/daily-cash-confirmations',
        params,
      }),
    }),
    getExpenseByCategoryReport: builder.query<
      ExpenseByCategoryReport,
      {
        branchId?: string | null;
        from: string;
        to: string;
        status?: number | null;
      }
    >({
      query: (params) => ({
        url: '/reports/expense-by-category',
        params,
      }),
    }),
    listDeliveryPerformanceOptions: builder.query<DeliveryPerformanceOptions, void>({
      query: () => '/reports/delivery-performance/options',
      providesTags: [
        { type: 'Branches', id: 'OPTIONS' },
        { type: 'Users', id: 'OPTIONS' },
      ],
    }),
    getDeliveryPerformanceReport: builder.query<
      DeliveryPerformanceReport,
      {
        branchId?: string | null;
        riderUserId?: string | null;
        deliveryCashierUserId?: string | null;
        from: string;
        to: string;
      }
    >({
      query: (params) => ({
        url: '/reports/delivery-performance',
        params,
      }),
    }),
    getParcelStatusSummaryReport: builder.query<
      ParcelStatusSummaryReport,
      {
        branchId?: string | null;
        from?: string | null;
        to?: string | null;
      }
    >({
      query: (params) => ({
        url: '/reports/parcel-status-summary',
        params,
      }),
    }),
    getStickerPrintUsageReport: builder.query<
      StickerPrintUsageReport,
      {
        branchId?: string | null;
        from?: string | null;
        to?: string | null;
      }
    >({
      query: (params) => ({
        url: '/reports/sticker-print-usage',
        params,
      }),
    }),
    getShiftRevenueReport: builder.query<
      ShiftRevenueReport,
      {
        branchId?: string | null;
        locationId?: string | null;
        shiftSessionId?: string | null;
        from: string;
        to: string;
      }
    >({
      query: (params) => ({
        url: '/reports/shift-revenue',
        params,
      }),
    }),
    getDailyCashierSalesReport: builder.query<
      DailyCashierSalesReport,
      {
        date: string;
        branchId?: string | null;
        locationId?: string | null;
        cashierUserId?: string | null;
        cashierType?: number | null;
      }
    >({
      query: (params) => ({
        url: '/reports/daily-cashier-sales',
        params,
      }),
    }),
    listDailyCashierSalesOptions: builder.query<DailyCashierSalesOptions, void>({
      query: () => '/reports/daily-cashier-sales/options',
      providesTags: [
        { type: 'Branches', id: 'OPTIONS' },
        { type: 'Locations', id: 'OPTIONS' },
      ],
    }),
    listDailyCashierSalesCashiers: builder.query<
      DailyCashierSalesCashierOption[],
      {
        date: string;
        branchId?: string | null;
        locationId?: string | null;
        cashierType?: number | null;
      }
    >({
      query: (params) => ({
        url: '/reports/daily-cashier-sales/cashiers',
        params,
      }),
    }),
    getBranchProfitabilityReport: builder.query<
      BranchProfitabilityReport,
      {
        branchId?: string | null;
        from: string;
        to: string;
      }
    >({
      query: (params) => ({
        url: '/reports/branch-profitability',
        params,
      }),
    }),
    getCreditExposureReport: builder.query<
      CreditExposureReport,
      {
        branchId?: string | null;
        agingBucket?: string | null;
      }
    >({
      query: (params) => ({
        url: '/reports/credit-exposure',
        params,
      }),
    }),
    getCustomerCreditAgingDetailReport: builder.query<
      CustomerCreditAgingDetailReport,
      {
        customerId?: string | null;
        agingBucket?: string | null;
        from?: string | null;
        to?: string | null;
      }
    >({
      query: (params) => ({
        url: '/reports/customer-credit-aging-detail',
        params,
      }),
    }),
    getToBePaidOutstandingReport: builder.query<
      ToBePaidOutstandingReport,
      {
        sourceBranchId?: string | null;
        destinationBranchId?: string | null;
        from?: string | null;
        to?: string | null;
      }
    >({
      query: (params) => ({
        url: '/reports/tobepaid-outstanding',
        params,
      }),
    }),
    getToBePaidCollectionsReconciliationReport: builder.query<
      ToBePaidCollectionsReconciliationReport,
      {
        sourceBranchId?: string | null;
        destinationBranchId?: string | null;
        from?: string | null;
        to?: string | null;
      }
    >({
      query: (params) => ({
        url: '/reports/tobepaid-collections-reconciliation',
        params,
      }),
    }),
    getStorageWaiverFinancialReport: builder.query<
      StorageWaiverFinancialReport,
      {
        branchId?: string | null;
        from: string;
        to: string;
      }
    >({
      query: (params) => ({
        url: '/reports/accounting/storage-waivers',
        params,
      }),
    }),
  }),
});

export const {
  useGetEmployeeMasterReportQuery,
  useGetAttendanceReportQuery,
  useGetLeaveRequestsReportQuery,
  useGetPayrollRegisterReportQuery,
  useGetPayrollOvertimeReportQuery,
  useGetPayrollAdjustmentsReportQuery,
  useGetPayrollJournalReconciliationReportQuery,
  useGetDailyCashConfirmationReportQuery,
  useGetExpenseByCategoryReportQuery,
  useListDeliveryPerformanceOptionsQuery,
  useGetDeliveryPerformanceReportQuery,
  useGetParcelStatusSummaryReportQuery,
  useGetStickerPrintUsageReportQuery,
  useGetShiftRevenueReportQuery,
  useGetDailyCashierSalesReportQuery,
  useListDailyCashierSalesCashiersQuery,
  useListDailyCashierSalesOptionsQuery,
  useGetBranchProfitabilityReportQuery,
  useGetCreditExposureReportQuery,
  useGetCustomerCreditAgingDetailReportQuery,
  useGetToBePaidOutstandingReportQuery,
  useGetToBePaidCollectionsReconciliationReportQuery,
  useGetStorageWaiverFinancialReportQuery,
} = reportingApi;
