import { listReceivingStaffOptions } from '../shipments/charge-exemption';
import { draftCustomerRoutes } from './draft-customer.routes';
import { Elysia, t } from 'elysia';
import { UUID } from '../../schemas/common';
import { authPlugin, requireAuth, requirePermissions } from '@/server/plugins/auth';
import { PermissionKeys } from '@/shared/permissions/constants';
import { listParcelChargeAgentOptionsSvc } from '../shipments/parcel-charge-agents.service';
import {
  cancelSelfServiceDraftCtrl,
  claimSelfServiceDraftCtrl,
  completeSelfServiceDraftCtrl,
  getSelfServiceDraftCtrl,
  listExpiredSelfServiceDraftsCtrl,
  listSelfServiceDraftsCtrl,
  releaseSelfServiceDraftCtrl,
  reopenExpiredSelfServiceDraftCtrl,
} from './agent.controller';

export const selfServiceAgentRoutes = new Elysia({ name: 'self-service-agent' })
  .use(authPlugin)
  .use(draftCustomerRoutes)
  .get('/charge-agent-options', ({ user }) => listParcelChargeAgentOptionsSvc(user!), {
    beforeHandle: [
      requireAuth(),
      requirePermissions(PermissionKeys.CanCompleteSelfServiceBookings),
    ],
    detail: { tags: ['Self-Service'], summary: 'List active charge agents at my branch' },
  })
  .get(
    '/receiving-staff-options',
    ({ query, user }) => listReceivingStaffOptions(user!.companyId ?? '', query.destinationId),
    {
      query: t.Object({ destinationId: UUID }),
      beforeHandle: [
        requireAuth(),
        requirePermissions(PermissionKeys.CanCompleteSelfServiceBookings),
      ],
      detail: {
        tags: ['Self-Service'],
        summary: 'List active destination staff for an exempt booking',
      },
    },
  )
  .get('/drafts', async ({ user }) => listSelfServiceDraftsCtrl(user!), {
    beforeHandle: [requireAuth(), requirePermissions(PermissionKeys.CanReadSelfServiceBookings)],
    detail: { tags: ['Self-Service'], summary: 'List self-service drafts for my branch' },
  })
  .get('/drafts/expired', async ({ user }) => listExpiredSelfServiceDraftsCtrl(user!), {
    beforeHandle: [requireAuth(), requirePermissions(PermissionKeys.CanReadSelfServiceBookings)],
    detail: {
      tags: ['Self-Service'],
      summary: 'List self-service drafts at my branch that expired in the last 7 days',
    },
  })
  .post(
    '/drafts/:id/reopen',
    async ({ params, user }) => reopenExpiredSelfServiceDraftCtrl(params.id, user!),
    {
      params: t.Object({ id: UUID }),
      beforeHandle: [
        requireAuth(),
        requirePermissions(PermissionKeys.CanCompleteSelfServiceBookings),
      ],
      detail: {
        tags: ['Self-Service'],
        summary: 'Reopen an expired self-service draft into my claim',
      },
    },
  )
  .get('/drafts/:id', async ({ params, user }) => getSelfServiceDraftCtrl(params.id, user!), {
    params: t.Object({ id: UUID }),
    beforeHandle: [requireAuth(), requirePermissions(PermissionKeys.CanReadSelfServiceBookings)],
    detail: { tags: ['Self-Service'], summary: 'Get a self-service draft' },
  })
  .post(
    '/drafts/:id/claim',
    async ({ params, user }) => claimSelfServiceDraftCtrl(params.id, user!),
    {
      params: t.Object({ id: UUID }),
      beforeHandle: [
        requireAuth(),
        requirePermissions(PermissionKeys.CanCompleteSelfServiceBookings),
      ],
      detail: { tags: ['Self-Service'], summary: 'Claim a self-service draft' },
    },
  )
  .post(
    '/drafts/:id/unclaim',
    ({ params, user }) => releaseSelfServiceDraftCtrl(params.id, user!),
    {
      params: t.Object({ id: UUID }),
      beforeHandle: [
        requireAuth(),
        requirePermissions(PermissionKeys.CanCompleteSelfServiceBookings),
      ],
      detail: { tags: ['Self-Service'], summary: 'Release your self-service draft claim' },
    },
  )
  .post(
    '/drafts/:id/complete',
    async ({ params, body, user }) => completeSelfServiceDraftCtrl(params.id, body, user!),
    {
      params: t.Object({ id: UUID }),
      body: t.Object({
        destinationId: UUID,
        pickupLocationId: t.Optional(t.Union([UUID, t.Null()])),
        parcelDetails: t.String({ minLength: 1, maxLength: 255 }),
        chargeCedis: t.Union([t.Number({ minimum: 0 }), t.String()]),
        paymentResponsibility: t.Union([
          t.Literal('SENDER'),
          t.Literal('RECEIVER'),
          t.Literal('SPLIT'),
        ]),
        senderSettlementMode: t.Union([t.Literal('PAY_NOW'), t.Literal('CREDIT')]),
        senderPartialPaymentCedis: t.Optional(
          t.Union([t.Number({ minimum: 0 }), t.String(), t.Null()]),
        ),
        callSender: t.Optional(t.Boolean()),
        homeDeliveryRequested: t.Optional(t.Boolean()),
        chargeAgentUserId: t.Optional(t.Union([UUID, t.Null()])),
        relatedStaffId: t.Optional(t.Union([UUID, t.Null()])),
      }),
      beforeHandle: [
        requireAuth(),
        requirePermissions(PermissionKeys.CanCompleteSelfServiceBookings),
      ],
      detail: {
        tags: ['Self-Service'],
        summary: 'Complete a self-service draft into a real booking',
      },
    },
  )
  .post(
    '/drafts/:id/cancel',
    async ({ params, body, user }) => cancelSelfServiceDraftCtrl(params.id, body.reason, user!),
    {
      params: t.Object({ id: UUID }),
      body: t.Object({ reason: t.String({ minLength: 1, maxLength: 1000 }) }),
      beforeHandle: [
        requireAuth(),
        requirePermissions(PermissionKeys.CanCompleteSelfServiceBookings),
      ],
      detail: { tags: ['Self-Service'], summary: 'Cancel a self-service draft' },
    },
  );
