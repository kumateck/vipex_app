import { Elysia, t } from 'elysia';
import { HttpStatus } from '../../utils/http-status';
import { PaginationRequestQueryProps, NonEmpty255, UUID } from '@/server/schemas/common';
import {
  authPlugin,
  type AuthUser,
  requireAnyPermissions,
  requireAuth,
  requirePermissions,
} from '@/server/plugins/auth';
import { PermissionKeys } from '@/shared/permissions/constants';
import { getLocationByIdCtrl, listLocationOptionsCtrl, listLocationsCtrl } from './controller';

import { telephonePatch } from './service';
import {
  createManagedLocation,
  deleteManagedLocation,
  updateManagedLocation,
} from './location-management';
import { suggestLocationPrefix } from '../booking-references';
import { Forbidden } from '@/server/utils/http-error';

function prefixActor(user: AuthUser | null) {
  if (!user?.companyId) throw Forbidden('A company is required to manage locations');
  return {
    companyId: user.companyId,
    actorId: user.sub,
    canMigrateBranchPrefix: user.permissions?.includes(PermissionKeys.CanUpdateBranches),
  };
}

import { receivingOfficeRoutes } from './receiving-offices';

export const locationsRoutes = new Elysia({ name: 'locations' })
  .use(authPlugin)
  .use(receivingOfficeRoutes)
  .get(
    '/options',
    async ({ query }) =>
      listLocationOptionsCtrl({
        companyId: query.companyId ?? null,
        branchId: query.branchId ?? null,
        search: query.search ?? null,
        canSend: query.canSend,
        canReceive: query.canReceive,
        includeDeleted: query.includeDeleted ?? null,
      }),
    {
      query: t.Object({
        companyId: t.Optional(UUID),
        branchId: t.Optional(UUID),
        search: t.Optional(t.String()),
        canSend: t.Optional(t.Boolean()),
        canReceive: t.Optional(t.Boolean()),
        includeDeleted: t.Optional(t.Boolean()),
      }),
      beforeHandle: [requireAuth(), requirePermissions(PermissionKeys.CanReadLocations)],
      detail: {
        tags: ['Locations'],
        summary: 'List location options',
        operationId: 'listLocationOptions',
      },
    },
  )
  .get(
    '/',
    async ({ query }) =>
      listLocationsCtrl({
        page: query.page,
        pageSize: query.pageSize,
        search: query.search,
        sort: query.sort,
        dateFrom: query.dateFrom,
        dateTo: query.dateTo,
        filters: {
          companyId: query.companyId ?? null,
          branchId: query.branchId ?? null,
          includeDeleted: query.includeDeleted ?? null,
        },
      }),
    {
      query: t.Object({
        ...PaginationRequestQueryProps,
        companyId: t.Optional(UUID),
        branchId: t.Optional(UUID),
        includeDeleted: t.Optional(t.Boolean()),
      }),
      beforeHandle: [requireAuth(), requirePermissions(PermissionKeys.CanReadLocations)],
      detail: { tags: ['Locations'], summary: 'List locations', operationId: 'listLocations' },
    },
  )
  .get(
    '/booking-prefix-suggestion',
    ({ query, user }) =>
      suggestLocationPrefix({ ...query, companyId: prefixActor(user).companyId }),
    {
      query: t.Object({
        branchId: UUID,
        name: NonEmpty255,
        code: t.Optional(t.String({ maxLength: 2 })),
      }),
      beforeHandle: [
        requireAuth(),
        requireAnyPermissions(PermissionKeys.CanCreateLocations, PermissionKeys.CanUpdateLocations),
      ],
    },
  )
  .get('/:id', async ({ params }) => getLocationByIdCtrl(params.id), {
    params: t.Object({ id: UUID }),
    beforeHandle: [requireAuth(), requirePermissions(PermissionKeys.CanReadLocations)],
  })
  .post(
    '/',
    async ({ body, set, user }) => {
      const { companyId: _companyId, createdBy: _createdBy, ...input } = body;
      const res = await createManagedLocation(prefixActor(user), {
        ...input,
        ...telephonePatch(input.telephone),
      });
      set.status = HttpStatus.CREATED;
      return res;
    },
    {
      body: t.Object({
        companyId: UUID,
        branchId: UUID,
        name: NonEmpty255,
        locationCode: t.Optional(t.String({ maxLength: 2 })),
        telephone: t.Optional(t.Union([t.String({ maxLength: 30 }), t.Null()])),
        createdBy: UUID,
        usePickupQueue: t.Optional(t.Boolean()),
        canSend: t.Optional(t.Boolean()),
        canReceive: t.Optional(t.Boolean()),
      }),
      beforeHandle: [requireAuth(), requirePermissions(PermissionKeys.CanCreateLocations)],
      detail: { tags: ['Locations'], summary: 'Create location', operationId: 'createLocation' },
    },
  )
  .patch(
    '/:id',
    ({ params, body, user }) =>
      updateManagedLocation(prefixActor(user), params.id, {
        ...body,
        ...telephonePatch(body.telephone),
      }),
    {
      params: t.Object({ id: UUID }),
      body: t.Object({
        name: t.Optional(NonEmpty255),
        locationCode: t.Optional(t.String({ maxLength: 2 })),
        migrateBookingPrefix: t.Optional(t.Boolean()),
        usePickupQueue: t.Optional(t.Boolean()),
        telephone: t.Optional(t.Union([t.String({ maxLength: 30 }), t.Null()])),
        canSend: t.Optional(t.Boolean()),
        canReceive: t.Optional(t.Boolean()),
      }),
      beforeHandle: [requireAuth(), requirePermissions(PermissionKeys.CanUpdateLocations)],
      detail: { tags: ['Locations'], summary: 'Update location', operationId: 'updateLocation' },
    },
  )
  .delete('/:id', ({ params, user }) => deleteManagedLocation(prefixActor(user), params.id), {
    params: t.Object({ id: UUID }),
    beforeHandle: [requireAuth(), requirePermissions(PermissionKeys.CanDeleteLocations)],
  });
