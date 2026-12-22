import type { CatalogReportKey } from '../types/catalog-report-key';
import type { CatalogReportDef } from './catalog.types';
import { ATTENDANCE_CATALOG } from './attendance-catalog';
import { CASH_CATALOG } from './cash-catalog';
import { CASHIER_CATALOG } from './cashier-catalog';
import { CASHIER_VARIANCE_CATALOG } from './cashier-variance-catalog';
import { CONSIGNMENTS_CATALOG } from './consignments-catalog';
import { CUSTOMERS_CATALOG } from './customers-catalog';
import { FINANCE_CATALOG } from './finance-catalog';
import { HOME_DELIVERY_CATALOG } from './home-delivery-catalog';
import { HR_CATALOG } from './hr-catalog';
import { HR_PROFILE_CATALOG } from './hr-profile-catalog';
import { LEAVE_CATALOG } from './leave-catalog';
import { INVENTORY_ACTIVITY_CATALOG } from './inventory-activity-catalog';
import { INVENTORY_CATALOG } from './inventory-catalog';
import { PARCELS_CATALOG } from './parcels-catalog';
import { PAYROLL_CATALOG } from './payroll-catalog';
import { PAYROLL_ITEMS_CATALOG } from './payroll-items-catalog';

const ALL: CatalogReportDef[] = [
  ...HR_CATALOG,
  ...HR_PROFILE_CATALOG,
  ...PAYROLL_CATALOG,
  ...PAYROLL_ITEMS_CATALOG,
  ...PARCELS_CATALOG,
  ...HOME_DELIVERY_CATALOG,
  ...CONSIGNMENTS_CATALOG,
  ...INVENTORY_CATALOG,
  ...INVENTORY_ACTIVITY_CATALOG,
  ...CUSTOMERS_CATALOG,
  ...CASHIER_CATALOG,
  ...CASHIER_VARIANCE_CATALOG,
  ...CASH_CATALOG,
  ...ATTENDANCE_CATALOG,
  ...LEAVE_CATALOG,
  ...FINANCE_CATALOG,
];

/** Every catalog report by key. */
export const CATALOG_REPORT_DEFS = Object.fromEntries(ALL.map((def) => [def.key, def])) as Record<
  CatalogReportKey,
  CatalogReportDef
>;

export function isCatalogReport(key: string): key is CatalogReportKey {
  return key in CATALOG_REPORT_DEFS;
}
