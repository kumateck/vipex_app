import { Elysia, t } from 'elysia';
import { authPlugin, requireAuth, requirePermissions, type AuthUser } from '@/server/plugins/auth';
import { UUID } from '@/server/schemas/common';
import { Forbidden } from '@/server/utils/http-error';
import { PermissionKeys } from '@/shared/permissions/constants';
import { MAX_HANDOVER_SIGNATURE_LENGTH } from '@/shared/shipments/handover-signature';
import { readNativeClient } from '../auth/device-headers';
import { cancelDelegatedReceiverHandover } from './services/receiver-handover/cancel-delegated';
import { waitForReceiverHandoverChange } from './services/receiver-handover-changes';
import {
  captureReceiverHandoverSignature,
  confirmSignedReceiverHandover,
  getReceiverHandoverPreview,
  listReceiverHandovers,
} from './services/receiver-handover.service';

const gate = [requireAuth(), requirePermissions(PermissionKeys.CanCreateReceiverPayments)];
const params = t.Object({ parcelId: UUID });
const signatureImage = t.String({ minLength: 1, maxLength: MAX_HANDOVER_SIGNATURE_LENGTH });
const signature = t.Union([
  t.Object({ source: t.Literal('touchscreen'), signatureImage }),
  t.Object({ source: t.Literal('wacom'), signatureImage }),
  t.Object({ source: t.Literal('topaz'), signatureImage, sigString: signatureImage }),
]);

function scope(user: AuthUser) {
  if (!user.companyId || !user.branchId) throw Forbidden('A company and branch are required');
  return { companyId: user.companyId, branchId: user.branchId, actorId: user.sub };
}

export const receiverHandoverRoutes = new Elysia({ name: 'receiver-handovers' })
  .use(authPlugin)
  .get(
    '/receiver-handovers',
    async ({ user, query, request, set }) => {
      const branch = scope(user as AuthUser);
      const { ifChanged, since, wait, ...listQuery } = query;
      const { revision, changed } = await waitForReceiverHandoverChange(branch, since, {
        signal: request.signal,
        exactHandover: Boolean(query.parcelId && query.handoverId),
        wait: wait !== '0',
      });
      set.headers['cache-control'] = 'no-store';
      // Opted-in clients keep their current page until a change or the database recheck.
      if (ifChanged && !changed) return { unchanged: true as const, revision };
      const page = await listReceiverHandovers({ ...branch, ...listQuery });
      return { ...page, revision };
    },
    {
      beforeHandle: gate,
      query: t.Object({
        after: t.Optional(t.String({ maxLength: 55, pattern: '^[0-9TZ:.-]+~[A-Za-z0-9_-]+$' })),
        parcelId: t.Optional(UUID),
        handoverId: t.Optional(UUID),
        search: t.Optional(t.String({ maxLength: 100 })),
        since: t.Optional(t.String({ maxLength: 80 })),
        ifChanged: t.Optional(t.Literal('1')),
        wait: t.Optional(t.Literal('0')),
      }),
    },
  )
  .get(
    '/receiver-handovers/:parcelId/signature',
    ({ params, query, user, request, set }) => {
      if (readNativeClient(request) !== 'desktop')
        throw Forbidden('Review signatures in Vipex Desktop');
      set.headers['cache-control'] = 'no-store';
      return getReceiverHandoverPreview({ ...scope(user as AuthUser), ...params, ...query });
    },
    { beforeHandle: gate, params, query: t.Object({ handoverId: UUID }) },
  )
  .post(
    '/receiver-handovers/:parcelId/signature',
    ({ params, body, user, request }) => {
      const client = readNativeClient(request);
      const source = body.signature.source;
      const allowed =
        (source === 'touchscreen' && client === 'mobile') ||
        (source === 'topaz' && client === 'desktop') ||
        (source === 'wacom' && client !== 'mobile');
      if (!allowed) throw Forbidden('This signature method is unavailable on this client');
      return captureReceiverHandoverSignature({ ...scope(user as AuthUser), ...params, ...body });
    },
    { beforeHandle: gate, params, body: t.Object({ handoverId: UUID, signature }) },
  )
  .post(
    '/receiver-handovers/:parcelId/cancel-delegated',
    ({ params, body, user }) =>
      cancelDelegatedReceiverHandover({ ...scope(user!), ...params, ...body }),
    { beforeHandle: gate, params, body: t.Object({ handoverId: UUID }) },
  )
  .post(
    '/receiver-handovers/:parcelId/confirm',
    ({ params, body, user, request }) => {
      if (readNativeClient(request) !== 'desktop')
        throw Forbidden('Confirm signed handovers in Vipex Desktop');
      return confirmSignedReceiverHandover({ ...scope(user as AuthUser), ...params, ...body });
    },
    { beforeHandle: gate, params, body: t.Object({ handoverId: UUID }) },
  );
