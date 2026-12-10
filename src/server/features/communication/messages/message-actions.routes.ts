import { Elysia } from 'elysia';
import type { AuthUser } from '@/server/plugins/auth';
import { authPlugin, requireAuth, requireModuleEnabled } from '@/server/plugins/auth';
import {
  forwardCommunicationMessageCtrl,
  listCommunicationThreadReadStateCtrl,
  listFlaggedCommunicationMessagesCtrl,
} from './controller';
import {
  CommunicationMessagesFlaggedQuerySchema,
  CommunicationMessagesForwardBodySchema,
  CommunicationMessagesIdParamSchema,
  CommunicationMessagesReadStateQuerySchema,
} from './schema';

const guard = [requireAuth(), requireModuleEnabled('communication_internal')];

function actor(user: unknown) {
  const auth = user as AuthUser | null;
  return { companyId: auth?.companyId ?? '', userId: auth?.sub ?? '' };
}

/** Pinned/starred lists, read positions for ticks, and forwarding to other conversations. */
export const CommunicationMessageActionRoutes = new Elysia({ name: 'message-actions' })
  .use(authPlugin)
  .get(
    '/flagged',
    async ({ query, user }) =>
      listFlaggedCommunicationMessagesCtrl({
        ...actor(user),
        threadId: query.threadId,
        flag: query.flag,
      }),
    { query: CommunicationMessagesFlaggedQuerySchema, beforeHandle: guard },
  )
  .get(
    '/read-state',
    async ({ query, user }) =>
      listCommunicationThreadReadStateCtrl({ ...actor(user), threadId: query.threadId }),
    { query: CommunicationMessagesReadStateQuerySchema, beforeHandle: guard },
  )
  .post(
    '/:id/forward',
    async ({ params, body, user }) =>
      forwardCommunicationMessageCtrl({
        ...actor(user),
        id: params.id,
        threadIds: body.threadIds,
      }),
    {
      params: CommunicationMessagesIdParamSchema,
      body: CommunicationMessagesForwardBodySchema,
      beforeHandle: guard,
    },
  );
