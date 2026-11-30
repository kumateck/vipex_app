import { Elysia, t } from 'elysia';
import { authPlugin, requireAuth, requireModuleEnabled } from '@/server/plugins/auth';
import { UUID } from '@/server/schemas/common';
import { getTicketAttachment, listTicketAttachments } from './attachments';
import { createCustomerServiceTicketsCtrl, listCustomerServiceTicketsCtrl } from './controller';
import {
  CustomerServiceTicketsCreateBodySchema,
  CustomerServiceTicketsListQuerySchema,
} from './schema';

const gate = [requireAuth(), requireModuleEnabled('communication_customer_service')];

export const CustomerServiceTicketsRoutes = new Elysia({ name: 'tickets' })
  .use(authPlugin)
  .get('/availability', () => ({ available: true }), { beforeHandle: gate })
  .get(
    '/:id/attachments',
    ({ user, params, set }) => {
      set.headers['cache-control'] = 'no-store';
      return listTicketAttachments(user!.companyId!, params.id);
    },
    { params: t.Object({ id: UUID }), beforeHandle: gate },
  )
  .get(
    '/:id/attachments/:attachmentId',
    ({ user, params }) => getTicketAttachment(user!.companyId!, params.id, params.attachmentId),
    { params: t.Object({ id: UUID, attachmentId: UUID }), beforeHandle: gate },
  )
  .get(
    '/',
    async ({ query, user }) =>
      listCustomerServiceTicketsCtrl({
        companyId: user!.companyId!,
        status: query.status ?? undefined,
        priority: query.priority ?? undefined,
      }),
    {
      query: CustomerServiceTicketsListQuerySchema,
      beforeHandle: [requireAuth(), requireModuleEnabled('communication_customer_service')],
    },
  )
  .post(
    '/',
    async ({ body, user }) =>
      createCustomerServiceTicketsCtrl({
        ...body,
        companyId: user!.companyId!,
        userId: user!.sub,
      }),
    {
      body: CustomerServiceTicketsCreateBodySchema,
      beforeHandle: [requireAuth(), requireModuleEnabled('communication_customer_service')],
    },
  );
