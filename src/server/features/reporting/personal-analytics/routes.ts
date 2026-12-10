import { Elysia, t } from 'elysia';
import { authPlugin, requireAuth, requirePermissions } from '@/server/plugins/auth';
import { PermissionKeys } from '@/shared/permissions/constants';
import { resolvePersonalAnalyticsScope } from './scope';
import { getPersonalAnalyticsReport } from './service';

export const personalAnalyticsRoutes = new Elysia({ name: 'personal-analytics' })
  .use(authPlugin)
  .get(
    '/personal-analytics',
    ({ user, query }) => getPersonalAnalyticsReport(resolvePersonalAnalyticsScope(user!, query)),
    {
      query: t.Object({
        from: t.String({ format: 'date' }),
        to: t.String({ format: 'date' }),
      }),
      beforeHandle: [requireAuth(), requirePermissions(PermissionKeys.CanViewPersonalAnalytics)],
      detail: {
        tags: ['Reporting'],
        summary: "The signed-in user's own work in a date range",
        operationId: 'getPersonalAnalytics',
      },
    },
  );
