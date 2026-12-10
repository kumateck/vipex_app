import { apiRequest } from '@mobile/lib/api';
import type {
  CommunicationEngagementRequest,
  CommunicationEngagementRequestTarget,
  MobileUserOption,
} from '@mobile/types/communication';

export async function listMobileUserOptions(accessToken: string): Promise<MobileUserOption[]> {
  return apiRequest<MobileUserOption[]>({
    path: '/users/options',
    token: accessToken,
  });
}

export async function listCommunicationEngagementRequestTargets(
  accessToken: string,
): Promise<CommunicationEngagementRequestTarget[]> {
  return apiRequest<CommunicationEngagementRequestTarget[]>({
    path: '/communication/engagement-requests/targets',
    token: accessToken,
  });
}

export async function listCommunicationEngagementRequests(
  accessToken: string,
  input?: {
    view?: 'incoming' | 'outgoing' | 'all';
    status?: 'pending' | 'approved' | 'declined';
  },
): Promise<CommunicationEngagementRequest[]> {
  return apiRequest<CommunicationEngagementRequest[]>({
    path: '/communication/engagement-requests',
    token: accessToken,
    query: {
      view: input?.view,
      status: input?.status,
    },
  });
}

export async function createCommunicationEngagementRequest(
  accessToken: string,
  input: {
    targetUserId: string;
    reasonCode?: string | null;
    reasonNote?: string | null;
    linkedEntityType?: string | null;
    linkedEntityId?: string | null;
    scope?: 'temporary' | 'persistent';
    expiresAt?: string | null;
  },
): Promise<CommunicationEngagementRequest> {
  return apiRequest<CommunicationEngagementRequest>({
    path: '/communication/engagement-requests',
    method: 'POST',
    token: accessToken,
    body: input,
  });
}

export async function approveCommunicationEngagementRequest(
  accessToken: string,
  input: { id: string },
): Promise<CommunicationEngagementRequest> {
  return apiRequest<CommunicationEngagementRequest>({
    path: `/communication/engagement-requests/${input.id}/approve`,
    method: 'POST',
    token: accessToken,
    body: {},
  });
}

export async function declineCommunicationEngagementRequest(
  accessToken: string,
  input: { id: string },
): Promise<CommunicationEngagementRequest> {
  return apiRequest<CommunicationEngagementRequest>({
    path: `/communication/engagement-requests/${input.id}/decline`,
    method: 'POST',
    token: accessToken,
    body: {},
  });
}

export async function registerCommunicationPushToken(
  accessToken: string,
  input: { token: string; platform: 'ios' | 'android' | 'web' },
): Promise<{ ok: boolean }> {
  return apiRequest<{ ok: boolean }>({
    path: '/communication/push/register',
    method: 'POST',
    token: accessToken,
    body: input,
  });
}

export async function unregisterCommunicationPushToken(
  accessToken: string,
  input: { token: string },
): Promise<{ ok: boolean }> {
  return apiRequest<{ ok: boolean }>({
    path: '/communication/push/unregister',
    method: 'POST',
    token: accessToken,
    body: input,
  });
}
