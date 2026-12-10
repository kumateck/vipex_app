import { Elysia, t } from 'elysia';
import { authPlugin, type AuthUser, requireAuth, requirePermissions } from '@/server/plugins/auth';
import { PermissionKeys } from '@/shared/permissions/constants';
import { CALL_RESPONSE_MAX_LENGTH, MAX_BULK_CALLS } from '@/shared/shipments/call-center-attempt';
import { UUID } from '../../../schemas/common';
import { resolveParcelDiscrepancyCtrl } from '../parcels.controller';
import {
  notifySavedCallAttempt,
  notifyBulkCallAttempts,
} from '../call-center-attempt-notification';
import { saveBulkCallOutcomeSvc } from '../parcel-bulk-call-outcome.service';
import { recordCallCenterContactSvc } from '../parcel-call-center-contact.service';
import { changeMainReceiverWithCallOutcomeSvc } from '../parcel-main-receiver-change.service';
import { findCustomerNameByExactTelephoneRepo } from '../../customers/repository';
const expectedAttemptId = t.Optional(t.String({ format: 'uuid' }));
const noteAndChannels = {
  responseNote: t.Optional(t.String({ maxLength: CALL_RESPONSE_MAX_LENGTH })),
  sendSms: t.Optional(t.Boolean()),
  sendEmail: t.Optional(t.Boolean()),
};
const callResultFields = {
  callResult: t.Union([t.Literal('missed'), t.Literal('unavailable'), t.Literal('picked')]),
  arrivalAction: t.Optional(t.Union([t.Literal('send_sms'), t.Literal('follow_up')])),
  outcome: t.Optional(
    t.Union([
      t.Literal('follow_up'),
      t.Literal('pickup'),
      t.Literal('delivery'),
      t.Literal('keep_current'),
    ]),
  ),
  ...noteAndChannels,
};

export const routes = new Elysia({ name: 'parcel-call-outcomes' })
  .use(authPlugin)
  .post(
    '/discrepancies/:id/resolve',
    async ({ params, body, user }) => {
      const authUser = user as AuthUser;
      return resolveParcelDiscrepancyCtrl({
        id: params.id,
        companyId: authUser.companyId ?? '',
        actorUserId: authUser.sub,
        resolutionNote: (body as { resolutionNote?: string | null }).resolutionNote ?? null,
      });
    },
    {
      params: t.Object({ id: UUID }),
      body: t.Object({
        resolutionNote: t.Optional(t.Union([t.String({ maxLength: 1000 }), t.Null()])),
      }),
      beforeHandle: [requireAuth(), requirePermissions(PermissionKeys.CanReadParcelIncoming)],
      detail: { tags: ['Shipments'], summary: 'Resolve parcel discrepancy' },
    },
  )
  .post(
    '/bulk-call-outcome',
    async ({ body, user }) => {
      const actor = user as AuthUser;
      const saved = await saveBulkCallOutcomeSvc({
        ...body,
        companyId: actor.companyId ?? '',
        branchId: actor.branchId ?? '',
        locationId: actor.locationId,
        actorUserId: actor.sub,
      });
      return {
        updatedCount: saved.length,
        notifications: await notifyBulkCallAttempts(actor, saved),
      };
    },
    {
      body: t.Object({
        ...callResultFields,
        confirmedSimilar: t.Literal(true),
        parcels: t.Array(t.Object({ parcelId: UUID, expectedAttemptId }), {
          minItems: 1,
          maxItems: MAX_BULK_CALLS,
        }),
      }),
      beforeHandle: [
        requireAuth(),
        requirePermissions(PermissionKeys.CanReadCallCenterParcelStatus),
      ],
      detail: {
        tags: ['Shipments'],
        summary: 'Record a shared call result and action for selected parcels',
      },
    },
  )
  .post(
    '/:id/call-center/contact',
    async ({ params, body, user }) => {
      const authUser = user as AuthUser;
      const saved = await recordCallCenterContactSvc({
        ...body,
        parcelId: params.id,
        companyId: authUser.companyId ?? '',
        branchId: authUser.branchId ?? '',
        locationId: authUser.locationId,
        actorUserId: authUser.sub,
      });
      return {
        ...saved,
        notification: await notifySavedCallAttempt(authUser, saved.id, saved.attempt),
      };
    },
    {
      params: t.Object({ id: UUID }),
      body: t.Object({
        ...callResultFields,
        expectedAttemptId,
        secondReceiverId: t.Optional(t.Union([UUID, t.Null()])),
      }),
      beforeHandle: [
        requireAuth(),
        requirePermissions(PermissionKeys.CanReadCallCenterParcelStatus),
      ],
      detail: {
        tags: ['Shipments'],
        summary: 'Record a call or change an assigned parcel outcome',
      },
    },
  )
  .get(
    '/call-center/receiver-lookup/:telephone',
    async ({ params, user }) => {
      const authUser = user as AuthUser;
      const telephone = params.telephone.replace(/\D/g, '');
      if (!/^\d{10}$/.test(telephone)) return null;
      if (!authUser.companyId) return null;
      return findCustomerNameByExactTelephoneRepo({ companyId: authUser.companyId, telephone });
    },
    {
      params: t.Object({ telephone: t.String({ minLength: 10, maxLength: 20 }) }),
      beforeHandle: [
        requireAuth(),
        requirePermissions(PermissionKeys.CanReadCallCenterParcelStatus),
      ],
      detail: {
        tags: ['Shipments'],
        summary: 'Find a main receiver by exact telephone for call outcome',
      },
    },
  )
  .post(
    '/:id/call-outcome/change-main-receiver',
    async ({ params, body, user }) => {
      const authUser = user as AuthUser;
      const saved = await changeMainReceiverWithCallOutcomeSvc({
        ...body,
        parcelId: params.id,
        companyId: authUser.companyId ?? '',
        branchId: authUser.branchId ?? '',
        locationId: authUser.locationId,
        actorUserId: authUser.sub,
      });
      return {
        ...saved,
        notification: await notifySavedCallAttempt(authUser, saved.id, saved.attempt),
      };
    },
    {
      params: t.Object({ id: UUID }),
      body: t.Object({
        telephone: t.String({ minLength: 10, maxLength: 20 }),
        fullname: t.Optional(t.String({ maxLength: 255 })),
        callResult: t.Literal('picked'),
        ...noteAndChannels,
        expectedAttemptId,
        outcome: t.Union([t.Literal('follow_up'), t.Literal('pickup'), t.Literal('delivery')]),
      }),
      beforeHandle: [
        requireAuth(),
        requirePermissions(PermissionKeys.CanReadCallCenterParcelStatus),
      ],
      detail: { tags: ['Shipments'], summary: 'Change main receiver and save parcel call outcome' },
    },
  );
