import { Elysia, t } from 'elysia';
import type { AuthUser } from '@/server/plugins/auth';
import {
  authPlugin,
  requireAuth,
  requireModuleEnabled,
  requirePermissions,
} from '@/server/plugins/auth';
import { PermissionKeys } from '@/shared/permissions/constants';
import { REPORT_REASONS } from './dto';
import {
  dismissReportSvc,
  listMessageReportsSvc,
  removeReportedMessageSvc,
  reportMessageSvc,
} from './service';

const participant = [requireAuth(), requireModuleEnabled('communication_internal')];
const moderator = [
  ...participant,
  requirePermissions(PermissionKeys.CanModerateCommunicationMessages),
];
const IdParams = t.Object({ id: t.String({ minLength: 1, maxLength: 25 }) });

function actor(user: unknown) {
  const auth = user as AuthUser | null;
  return { companyId: auth?.companyId ?? '', userId: auth?.sub ?? '' };
}

/** Message reports: any participant files one; moderators review the queue. */
export const CommunicationModerationRoutes = new Elysia({ name: 'moderation' })
  .use(authPlugin)
  .post('/reports', ({ body, user }) => reportMessageSvc({ ...actor(user), ...body }), {
    body: t.Object({
      messageId: t.String({ minLength: 1, maxLength: 25 }),
      reason: t.Union(REPORT_REASONS.map((reason) => t.Literal(reason))),
      note: t.Optional(t.Nullable(t.String({ maxLength: 500 }))),
    }),
    beforeHandle: participant,
  })
  .get(
    '/reports',
    ({ query, user }) => listMessageReportsSvc({ ...actor(user), scope: query.scope ?? 'open' }),
    {
      query: t.Object({ scope: t.Optional(t.Union([t.Literal('open'), t.Literal('closed')])) }),
      beforeHandle: moderator,
    },
  )
  .post(
    '/reports/:id/dismiss',
    ({ params, user }) => dismissReportSvc({ ...actor(user), ...params }),
    {
      params: IdParams,
      beforeHandle: moderator,
    },
  )
  .post(
    '/reports/:id/remove-message',
    ({ params, user }) => removeReportedMessageSvc({ ...actor(user), ...params }),
    { params: IdParams, beforeHandle: moderator },
  );
