import { Elysia, t } from 'elysia';
import {
  authPlugin,
  type AuthUser,
  requireAnyPermissions,
  requireAuth,
  requirePermissions,
} from '@/server/plugins/auth';
import { PermissionKeys } from '@/shared/permissions/constants';
import { HttpStatus } from '../../../utils/http-status';
import { UUID } from '../../../schemas/common';
import { createParcelCtrl, updateParcelCtrl } from '../parcels.controller';
import { Gone } from '@/server/utils/http-error';
import { legacyCallOutcomeFromParcelPatch } from '../legacy-call-outcome';
import { ParcelStatus } from '@/db/schemas/enums';
export const routes = new Elysia({ name: 'parcel-mutations' })
  .use(authPlugin)
  .post(
    '/',
    async ({ body, set, user }) => {
      const { requestId, ...details } = body;
      const res = await createParcelCtrl(details, { actor: user as AuthUser, requestId });
      set.status = HttpStatus.CREATED;
      return res;
    },
    {
      body: t.Object({
        companyId: UUID,
        sourceId: UUID,
        destinationId: UUID,
        pickupLocationId: t.Optional(t.Union([UUID, t.Null()])),
        bookingId: UUID,
        bookingCode: t.Optional(t.String()),
        requestId: t.Optional(
          t.String({ minLength: 16, maxLength: 64, pattern: '^[A-Za-z0-9_-]+$' }),
        ),
        trackingCode: t.String(),
        senderId: UUID,
        receiverId: UUID,
        relatedStaffId: t.Optional(t.Union([UUID, t.Null()])),
        status: t.Number(),
        parcelDetails: t.String({ minLength: 1, maxLength: 255 }),
        parcelContent: t.String({ minLength: 1, maxLength: 255 }),
        parcelValueCedis: t.Optional(t.Union([t.Number(), t.String()])),
        chargeCedis: t.Optional(t.Union([t.Number(), t.String()])),
        plannedToBePaidCedis: t.Optional(t.Union([t.Number(), t.String()])),
        method: t.Number(),
        createdBy: t.Optional(UUID),
        cashierSessionId: t.Optional(UUID),
      }),
      beforeHandle: [requireAuth(), requirePermissions(PermissionKeys.CanCreateParcels)],
      detail: { tags: ['Shipments'], summary: 'Create parcel' },
    },
  )
  .patch(
    '/:id',
    async ({ params, body, user }) => {
      const authUser = user as AuthUser;
      if (body.status === ParcelStatus.ARRIVED_AT_DESTINATION)
        requireAnyPermissions(
          PermissionKeys.CanReadParcelIncoming,
          PermissionKeys.CanReadParcelScan,
        )({ user: authUser });
      if (legacyCallOutcomeFromParcelPatch(body)) {
        throw Gone('Record the call result and next action through Called');
      }
      return updateParcelCtrl(
        params.id,
        body as {
          status?: number;
          destinationId?: string;
          sourceLocationId?: string | null;
          parcelDetails?: string;
          parcelContent?: string;
          secondReceiverId?: string | null;
          cardId?: string | null;
          cardNumber?: string | null;
          secondCardId?: string | null;
          secondCardNumber?: string | null;
          confirmedBy?: string | null;
          confirmedAt?: string | null;
          parcelValueCedis?: number | string | null;
          chargeCedis?: number | string | null;
          pickupLocationId?: string | null;
          method?: number;
          taxReportConfirmation?: boolean;
          receiverOtpVerificationToken?: string;
          receiverOtpTarget?: 'main' | 'second';
        },
        authUser.sub,
        { companyId: authUser.companyId ?? '', branchId: authUser.branchId ?? '' },
      );
    },
    {
      params: t.Object({ id: UUID }),
      body: t.Object({
        status: t.Optional(t.Number()),
        destinationId: t.Optional(UUID),
        sourceLocationId: t.Optional(t.Union([UUID, t.Null()])),
        parcelDetails: t.Optional(t.String()),
        parcelContent: t.Optional(t.String()),
        secondReceiverId: t.Optional(t.Union([UUID, t.Null()])),
        cardId: t.Optional(t.Union([UUID, t.Null()])),
        cardNumber: t.Optional(t.Union([t.String(), t.Null()])),
        secondCardId: t.Optional(t.Union([UUID, t.Null()])),
        secondCardNumber: t.Optional(t.Union([t.String(), t.Null()])),
        confirmedBy: t.Optional(t.Union([UUID, t.Null()])),
        confirmedAt: t.Optional(t.Union([t.String({ format: 'date-time' }), t.Null()])),
        parcelValueCedis: t.Optional(t.Union([t.Number(), t.String(), t.Null()])),
        chargeCedis: t.Optional(t.Union([t.Number(), t.String(), t.Null()])),
        pickupLocationId: t.Optional(t.Union([UUID, t.Null()])),
        method: t.Optional(t.Number()),
        taxReportConfirmation: t.Optional(t.Boolean()),
        receiverOtpVerificationToken: t.Optional(t.String({ minLength: 1 })),
        receiverOtpTarget: t.Optional(t.Union([t.Literal('main'), t.Literal('second')])),
      }),
      beforeHandle: [
        requireAuth(),
        // Operational parcel edits use this route. Call-center dispositions use /call-center/contact.
        requireAnyPermissions(
          PermissionKeys.CanUpdateParcels,
          PermissionKeys.CanCompleteOfficePickup,
          PermissionKeys.CanReadParcelScan,
          PermissionKeys.CanMarkDoorstepCalled,
          PermissionKeys.CanReadParcelIncoming,
        ),
      ],
      detail: { tags: ['Shipments'], summary: 'Update parcel' },
    },
  );
