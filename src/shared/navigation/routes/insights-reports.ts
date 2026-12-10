import type { Route } from '../types';
import { REPORTS_FINANCE_PAYROLL } from './reports-finance-payroll';
import { REPORTS_OPERATIONS_AUDIT } from './reports-operations-audit';
import { REPORTS_WORKFORCE_CUSTOMERS } from './reports-workforce-customers';

export const INSIGHTS_REPORTS_ROUTES: Route = {
  title: 'Insights',
  menu: [...REPORTS_FINANCE_PAYROLL, ...REPORTS_WORKFORCE_CUSTOMERS, ...REPORTS_OPERATIONS_AUDIT],
};
