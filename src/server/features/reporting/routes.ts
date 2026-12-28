import { operationRoutes } from './operations';
import { Elysia } from 'elysia';
import {
  cashierReportRoutes,
  accountingReportRoutes,
  peopleReportRoutes,
  parcelReportRoutes,
} from './report-routes';

export const reportingRoutes = new Elysia({ name: 'reporting' })
  .use(operationRoutes)
  .use(cashierReportRoutes)
  .use(accountingReportRoutes)
  .use(peopleReportRoutes)
  .use(parcelReportRoutes);
