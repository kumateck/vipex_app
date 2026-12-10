import { withDraftCustomerTypes, withDraftCustomerTypesList } from '../shipments/charge-exemption';
import { Conflict, Forbidden } from '@/server/utils/http-error';
import type { AuthUser } from '@/server/plugins/auth';
import { claimedDraftExpiry } from './draft-expiry';
import {
  listExpiredSelfServiceDraftsRepo,
  reopenExpiredSelfServiceDraftRepo,
} from './expired-drafts.repository';

const EXPIRED_LIST_LIMIT = 200;

function branchOf(agentUser: AuthUser) {
  if (!agentUser.companyId || !agentUser.branchId) throw Forbidden('Branch context is required');
  return { companyId: agentUser.companyId, branchId: agentUser.branchId };
}

/** Bookings at my branch that ran out of time in the last 7 days (newest first, up to 200). */
export async function listExpiredSelfServiceDraftsSvc(agentUser: AuthUser) {
  const drafts = await listExpiredSelfServiceDraftsRepo({
    ...branchOf(agentUser),
    limit: EXPIRED_LIST_LIMIT,
  });
  return withDraftCustomerTypesList(drafts);
}

/** Reopens an expired booking into my claim so I can charge and complete it as normal. */
export async function reopenExpiredSelfServiceDraftSvc(id: string, agentUser: AuthUser) {
  const reopened = await reopenExpiredSelfServiceDraftRepo({
    id,
    ...branchOf(agentUser),
    claimedBy: agentUser.sub,
    expiresAt: claimedDraftExpiry(new Date(0)),
  });
  if (!reopened) {
    throw Conflict('This booking is no longer expired at your branch. Refresh the queue.');
  }
  return withDraftCustomerTypes(reopened);
}
