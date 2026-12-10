import { Elysia } from 'elysia';
import type { AuthUser } from '@/server/plugins/auth';
import { authPlugin, requireAuth, requireModuleEnabled } from '@/server/plugins/auth';
import { CommunicationCallsIdParamSchema } from '../calls/schema';
import {
  getCallGuestLinkSvc,
  shareCallGuestLinkSvc,
  stopCallGuestLinkSvc,
} from './call-link-service';

const guard = [requireAuth(), requireModuleEnabled('communication_calls_livekit')];
const actor = (user: unknown, callId: string) => ({
  companyId: (user as AuthUser | null)?.companyId ?? '',
  userId: (user as AuthUser | null)?.sub ?? '',
  callId,
});

/** Guest link of a group call: `/calls/:id/guest-link` (read, share, stop). */
export const CallGuestLinkRoutes = new Elysia({ name: 'call-guest-link' })
  .use(authPlugin)
  .get('/:id/guest-link', ({ params, user }) => getCallGuestLinkSvc(actor(user, params.id)), {
    params: CommunicationCallsIdParamSchema,
    beforeHandle: guard,
  })
  .post('/:id/guest-link', ({ params, user }) => shareCallGuestLinkSvc(actor(user, params.id)), {
    params: CommunicationCallsIdParamSchema,
    beforeHandle: guard,
  })
  .delete('/:id/guest-link', ({ params, user }) => stopCallGuestLinkSvc(actor(user, params.id)), {
    params: CommunicationCallsIdParamSchema,
    beforeHandle: guard,
  });
