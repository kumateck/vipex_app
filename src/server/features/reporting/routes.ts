import { Elysia } from 'elysia';
import {
  cashierReportRoutes,
  accountingReportRoutes,
  peopleReportRoutes,
  parcelReportRoutes,
} from './report-routes';

export const reportingRoutes = new Elysia({ name: 'reporting' })
  .use(cashierReportRoutes)
  .use(accountingReportRoutes)
  .use(peopleReportRoutes)
  .use(parcelReportRoutes);
