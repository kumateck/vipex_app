import type { Route } from '../types';
import { COMMERCIAL_CUSTOMERS_ROUTES } from './commercial-customers';
import { COMMERCIAL_ENGAGEMENT_ROUTES } from './commercial-engagement';
import { FINANCE_ACCOUNTING_ROUTES } from './finance-accounting';
import { FINANCE_CREDIT_RECONCILIATION_ROUTES } from './finance-credit-reconciliation';
import { FLEET_TRANSPORT_ROUTES } from './fleet-transport';
import { GOVERNANCE_ROUTES } from './governance';
import { HUMAN_CAPITAL_ROUTES } from './human-capital';
import { INSIGHTS_ANALYTICS_ROUTES } from './insights-analytics';
import { INSIGHTS_REPORTS_ROUTES } from './insights-reports';
import { OPERATIONS_ROUTES } from './operations';
import { SUPPLY_CHAIN_INVENTORY_ROUTES } from './supply-chain-inventory';
import { SUPPLY_CHAIN_PROCUREMENT_ROUTES } from './supply-chain-procurement';
import { TECHNOLOGY_ACCESS_ROUTES } from './technology-access';
import { TECHNOLOGY_PLATFORM_ROUTES } from './technology-platform';
import { WORKSPACE_ROUTES } from './workspace';

/** Navigation sections in display order. Sections sharing a title are merged into one group. */
export const BASE_ROUTES: Route[] = [
  WORKSPACE_ROUTES,
  OPERATIONS_ROUTES,
  FLEET_TRANSPORT_ROUTES,
  COMMERCIAL_CUSTOMERS_ROUTES,
  FINANCE_ACCOUNTING_ROUTES,
  HUMAN_CAPITAL_ROUTES,
  SUPPLY_CHAIN_PROCUREMENT_ROUTES,
  FINANCE_CREDIT_RECONCILIATION_ROUTES,
  GOVERNANCE_ROUTES,
  COMMERCIAL_ENGAGEMENT_ROUTES,
  INSIGHTS_ANALYTICS_ROUTES,
  TECHNOLOGY_ACCESS_ROUTES,
  TECHNOLOGY_PLATFORM_ROUTES,
  SUPPLY_CHAIN_INVENTORY_ROUTES,
  INSIGHTS_REPORTS_ROUTES,
];
