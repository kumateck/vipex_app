import { Elysia, t } from 'elysia';
import { authPlugin, requireAuth, requirePermissions } from '@/server/plugins/auth';
import { UUID } from '@/server/schemas/common';
import { PermissionKeys } from '@/shared/permissions/constants';
import {
  assignReceiverDelegation,
  getReceiverDelegationOverview,
  revokeReceiverDelegation,
} from './service';

const beforeHandle = [requireAuth(), requirePermissions(PermissionKeys.CanCreateReceiverPayments)];

export const receiverDelegationRoutes = new Elysia({ name: 'receiver-cashier-delegation' })
  .use(authPlugin)
  .get(
    '/receiver-delegation',
    ({ user, set }) => {
      set.headers['Cache-Control'] = 'no-store';
      return getReceiverDelegationOverview(user!);
    },
    { beforeHandle },
  )
  .post(
    '/receiver-delegation',
    ({ user, body }) => assignReceiverDelegation(user!, body.delegateId, body.mode),
    {
      beforeHandle,
      body: t.Object({
        delegateId: UUID,
        mode: t.Union([t.Literal('assist'), t.Literal('cover')]),
      }),
    },
  )
  .delete(
    '/receiver-delegation/:id',
    ({ user, params }) => revokeReceiverDelegation(user!, params.id),
    {
      beforeHandle,
      params: t.Object({ id: UUID }),
    },
  );
