import { Elysia } from 'elysia';
import type { AuthUser } from '@/server/plugins/auth';
import { authPlugin, requireAuth, requireModuleEnabled } from '@/server/plugins/auth';
import { createCommunicationThreadsCtrl, listCommunicationThreadsCtrl } from './controller';
import {
  CommunicationThreadsCreateBodySchema,
  CommunicationThreadsListQuerySchema,
} from './schema';

export const CommunicationThreadsRoutes = new Elysia({ name: 'threads' })
  .use(authPlugin)
  .get(
    '/',
    async ({ query, user }) =>
      listCommunicationThreadsCtrl({
        companyId: (user as AuthUser | null)?.companyId ?? '',
        userId: (user as AuthUser | null)?.sub ?? '',
        threadType: query.threadType ?? null,
        includeConference: query.include === 'conference',
      }),
    {
      query: CommunicationThreadsListQuerySchema,
      beforeHandle: [requireAuth(), requireModuleEnabled('communication_internal')],
    },
  )
  .post(
    '/',
    async ({ body, user }) =>
      createCommunicationThreadsCtrl({
        companyId: (user as AuthUser | null)?.companyId ?? '',
        userId: (user as AuthUser | null)?.sub ?? '',
        threadType: body.threadType as 'direct' | 'group' | 'channel',
        title: body.title ?? null,
        description: body.description,
        photo: body.photo,
        actorScope: {
          branchId: (user as AuthUser | null)?.branchId,
          locationId: (user as AuthUser | null)?.locationId,
          branchType: (user as AuthUser | null)?.branchType,
        },
        participantUserIds: body.participantUserIds,
        branchId: body.branchId ?? null,
        locationId: body.locationId ?? null,
      }),
    {
      body: CommunicationThreadsCreateBodySchema,
      beforeHandle: [requireAuth(), requireModuleEnabled('communication_internal')],
    },
  );
