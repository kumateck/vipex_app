import type { SQL } from 'drizzle-orm';
import type { DeliveryFeeCharge, HomeDeliveryStatus } from '@/shared/reporting/home-delivery-fees';

/** Query parameters every catalog report accepts; each report reads the ones it needs. */
export interface CatalogQuery {
  from?: string;
  to?: string;
  branchId?: string;
  departmentId?: string;
  employeeId?: string;
  customerId?: string;
  payrollCycleId?: string;
  deliveryStatus?: HomeDeliveryStatus;
  feeCharge?: DeliveryFeeCharge;
}

/** A validated request: company, the branch the user may see, and the parsed date range. */
export interface CatalogScope {
  companyId: string;
  /** Chosen branch, or the user's own branch when they are not at head office. */
  branchId: string | null;
  departmentId: string | null;
  employeeId: string | null;
  customerId: string | null;
  payrollCycleId: string | null;
  /** Home delivery fee filters; unset means all. */
  deliveryStatus?: HomeDeliveryStatus | null;
  feeCharge?: DeliveryFeeCharge | null;
  /** Start of the first day (inclusive). Set only for dated reports. */
  from: Date | null;
  /** Start of the day after the last day (exclusive). Set only for dated reports. */
  until: Date | null;
  /** The moment the report runs, for ages and "as of" figures. */
  now: Date;
}

export interface CatalogReportDefinition {
  /** Route segment: `GET /reports/catalog/<key>`. */
  key: string;
  summary: string;
  /** The report's own `CanViewReport*` permission, the same key that gates its page. */
  permission: string;
  /** Company module the data belongs to, when the area is a paid module. */
  module?: string;
  /** Requires `from` and `to` (1 to 366 days). */
  dated?: boolean;
  /** Parameters that must be present. */
  required?: ReadonlyArray<'employeeId' | 'payrollCycleId' | 'customerId'>;
  /** The report's SELECT. It must not end in LIMIT: the runner adds the row cap. */
  query: (scope: CatalogScope) => SQL;
}

export interface CatalogReportResponse {
  generatedAt: string;
  /** True when more rows matched than the cap; the first `rowLimit` rows are returned. */
  truncated: boolean;
  rowLimit: number;
  rows: Record<string, unknown>[];
}
