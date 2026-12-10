import { fcmAccessToken, fcmServiceAccount } from './fcm-auth';

const PUSH_TIMEOUT_MS = 10_000;

export type PushContent = { title: string; body: string; data?: Record<string, unknown> };

/** FCM data values must be strings; empty values are left out. */
export function fcmData(data: Record<string, unknown> | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(data ?? {})) {
    if (value === null || value === undefined || value === '') continue;
    out[key] = typeof value === 'string' ? value : JSON.stringify(value);
  }
  return out;
}

/** Android notification channels created by the app (MainApplication.kt). */
export function androidChannelFor(data: Record<string, unknown> | undefined) {
  return data?.type === 'communication.call' ? 'calls' : 'messages';
}

/** A ringing call: sent as data only, so the app can draw a full-screen call notification. */
export function isRingPush(data: Record<string, unknown> | undefined) {
  return data?.type === 'communication.call' && (data.ring === true || data.ring === 'true');
}

export function fcmMessage(token: string, content: PushContent) {
  if (isRingPush(content.data)) {
    return {
      message: {
        token,
        data: fcmData({ ...content.data, title: content.title, body: content.body }),
        // A ring is useless after the 45 second ring window.
        android: { priority: 'high', ttl: '45s' },
        apns: {
          headers: { 'apns-priority': '10' },
          payload: {
            aps: { alert: { title: content.title, body: content.body }, sound: 'default' },
          },
        },
      },
    };
  }
  return {
    message: {
      token,
      notification: { title: content.title, body: content.body },
      data: fcmData(content.data),
      android: {
        priority: 'high',
        notification: { sound: 'default', channel_id: androidChannelFor(content.data) },
      },
      apns: { payload: { aps: { sound: 'default' } } },
    },
  };
}

/** Whether an FCM error means the token is gone for good (app removed, token replaced). */
export function isDeadTokenError(status: number, body: string) {
  return (
    status === 404 ||
    (status === 400 && body.includes('INVALID_ARGUMENT') && body.includes('token')) ||
    body.includes('UNREGISTERED')
  );
}

/**
 * Sends one notification to each FCM token. Returns the tokens FCM reports as dead so the
 * caller can switch them off. Does nothing when Firebase is not configured.
 */
export async function sendFcmPush(tokens: string[], content: PushContent): Promise<string[]> {
  const account = fcmServiceAccount();
  if (!account || !tokens.length) return [];
  const accessToken = await fcmAccessToken(account);
  const url = `https://fcm.googleapis.com/v1/projects/${account.projectId}/messages:send`;
  const dead: string[] = [];
  await Promise.all(
    tokens.map(async (token) => {
      const response = await fetch(url, {
        method: 'POST',
        headers: { authorization: `Bearer ${accessToken}`, 'content-type': 'application/json' },
        body: JSON.stringify(fcmMessage(token, content)),
        signal: AbortSignal.timeout(PUSH_TIMEOUT_MS),
      });
      if (response.ok) return;
      if (isDeadTokenError(response.status, await response.text())) dead.push(token);
    }),
  );
  return dead;
}
