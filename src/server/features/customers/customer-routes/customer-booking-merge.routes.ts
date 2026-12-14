import { Elysia, t } from 'elysia';
import { UUID } from '@/server/schemas/common';
import { authPlugin, requireAuth, requirePermissions } from '@/server/plugins/auth';
import { Forbidden } from '@/server/utils/http-error';
import { PermissionKeys } from '@/shared/permissions/constants';
import { findMergeCustomers, mergeCustomersForBooking } from '../booking-merge';

const telephone = t.String({ pattern: '^[0-9]{10}$' });
const gate = [requireAuth(), requirePermissions(PermissionKeys.CanMergeCustomers)];

export const customerBookingMergeRoutes = new Elysia({ name: 'customer-booking-merges' })
  .use(authPlugin)
  .get(
    '/booking-merges/customers',
    ({ user, query }) => {
      if (!user?.companyId) throw Forbidden('Company access is required');
      return findMergeCustomers(user.companyId, query.telephone);
    },
    { query: t.Object({ telephone }), beforeHandle: gate },
  )
  .post(
    '/booking-merges',
    ({ user, body }) => {
      if (!user?.companyId) throw Forbidden('Company access is required');
      return mergeCustomersForBooking(user.companyId, user.sub, body);
    },
    {
      body: t.Object({
        sourceId: UUID,
        targetId: UUID,
        sourceVersion: t.String({ minLength: 1, maxLength: 50 }),
        targetVersion: t.String({ minLength: 1, maxLength: 50 }),
        telephone,
        telephone2: telephone,
        reason: t.String({ minLength: 5, maxLength: 1000 }),
      }),
      beforeHandle: gate,
    },
  );
