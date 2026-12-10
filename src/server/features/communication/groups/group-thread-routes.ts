import { Elysia, t } from 'elysia';
import {
  authPlugin,
  requireAuth,
  requireModuleEnabled,
  type AuthUser,
} from '@/server/plugins/auth';
import { GroupPhotoSchema } from './schema';
import { changeGroupThread, getGroupThread, listGroupInvitees } from './group-thread-service';

const id = t.Object({ id: t.String({ minLength: 1 }) });

function groupActor(user: AuthUser | null) {
  return {
    companyId: user?.companyId ?? '',
    userId: user?.sub ?? '',
    branchId: user?.branchId,
    locationId: user?.locationId,
    branchType: user?.branchType,
  };
}

export const groupThreadRoutes = new Elysia({ name: 'communication-group-conversations' })
  .use(authPlugin)

  .get(
    '/invitees',
    ({ user, query }) => listGroupInvitees(groupActor(user as AuthUser | null), query.threadId),
    {
      beforeHandle: [requireAuth(), requireModuleEnabled('communication_internal')],
      query: t.Object({ threadId: t.Optional(t.String({ minLength: 1 })) }),
    },
  )
  .get(
    '/:id',
    ({ user, params }) => getGroupThread(groupActor(user as AuthUser | null), params.id),
    { params: id, beforeHandle: [requireAuth(), requireModuleEnabled('communication_internal')] },
  )
  .patch(
    '/:id',
    ({ user, params, body }) =>
      changeGroupThread(groupActor(user as AuthUser | null), params.id, body),
    {
      beforeHandle: [requireAuth(), requireModuleEnabled('communication_internal')],
      params: id,
      body: t.Union([
        t.Object({
          type: t.Literal('details'),
          details: t.Object({
            name: t.String({ minLength: 1, maxLength: 255 }),
            description: t.Optional(t.Nullable(t.String({ maxLength: 1000 }))),
            photo: t.Optional(t.Nullable(GroupPhotoSchema)),
          }),
        }),
        t.Object({
          type: t.Literal('add'),
          userIds: t.Array(t.String({ minLength: 1 }), { minItems: 1, maxItems: 100 }),
        }),
        t.Object({
          type: t.Literal('role'),
          userId: t.String({ minLength: 1 }),
          admin: t.Boolean(),
        }),
        t.Object({ type: t.Literal('remove'), userId: t.String({ minLength: 1 }) }),
      ]),
    },
  );
