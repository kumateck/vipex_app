import { ATTENDANCE_CATALOG_REPORTS } from './areas/attendance';
import { CASHIER_CATALOG_REPORTS } from './areas/cashier';
import { CONSIGNMENT_CATALOG_REPORTS } from './areas/consignments';
import { CUSTOMER_CATALOG_REPORTS } from './areas/customers';
import { FINANCE_CATALOG_REPORTS } from './areas/finance';
import { HOME_DELIVERY_CATALOG_REPORTS } from './areas/home-delivery';
import { HR_CATALOG_REPORTS } from './areas/hr';
import { INVENTORY_CATALOG_REPORTS } from './areas/inventory';
import { PARCEL_CATALOG_REPORTS } from './areas/parcels';
import { PAYROLL_CATALOG_REPORTS } from './areas/payroll';
import type { CatalogReportDefinition } from './types';

/** Every catalog report, one route each. Keys must be unique. */
export const CATALOG_REPORTS: readonly CatalogReportDefinition[] = [
  ...HR_CATALOG_REPORTS,
  ...PAYROLL_CATALOG_REPORTS,
  ...PARCEL_CATALOG_REPORTS,
  ...HOME_DELIVERY_CATALOG_REPORTS,
  ...CONSIGNMENT_CATALOG_REPORTS,
  ...INVENTORY_CATALOG_REPORTS,
  ...CUSTOMER_CATALOG_REPORTS,
  ...CASHIER_CATALOG_REPORTS,
  ...ATTENDANCE_CATALOG_REPORTS,
  ...FINANCE_CATALOG_REPORTS,
];
