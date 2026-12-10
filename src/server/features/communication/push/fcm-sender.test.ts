import { describe, expect, test } from 'bun:test';
import { generateKeyPairSync, createVerify } from 'node:crypto';
import { signServiceAccountJwt } from './fcm-auth';
import { fcmData, fcmMessage, isDeadTokenError } from './fcm-sender';
import { isExpoPushToken } from './sender';

describe('FCM push', () => {
  test('stringifies data values and drops empty ones', () => {
    expect(fcmData({ type: 'communication.call', callId: 'c1', channelId: null, n: 2 })).toEqual({
      type: 'communication.call',
      callId: 'c1',
      n: '2',
    });
  });

  test('builds a high-priority message for one token', () => {
    const message = fcmMessage('tok', { title: 'Ama', body: 'Hi', data: { threadId: 't1' } });
    expect(message.message.token).toBe('tok');
    expect(message.message.notification).toEqual({ title: 'Ama', body: 'Hi' });
    expect(message.message.data).toEqual({ threadId: 't1' });
    expect(message.message.android.priority).toBe('high');
    expect(message.message.android.notification?.channel_id).toBe('messages');
    expect(
      fcmMessage('tok', { title: 'Call', body: '', data: { type: 'communication.call' } }).message
        .android.notification?.channel_id,
    ).toBe('calls');
  });

  test('recognises dead-token errors', () => {
    expect(isDeadTokenError(404, '{"error":{"status":"NOT_FOUND"}}')).toBe(true);
    expect(isDeadTokenError(400, '{"details":[{"errorCode":"UNREGISTERED"}]}')).toBe(true);
    expect(isDeadTokenError(500, 'INTERNAL')).toBe(false);
  });

  test('routes Expo tokens to Expo and others to FCM', () => {
    expect(isExpoPushToken('ExponentPushToken[abc]')).toBe(true);
    expect(isExpoPushToken('ExpoPushToken[abc]')).toBe(true);
    expect(isExpoPushToken('fGx1:APA91bH-device-token')).toBe(false);
  });

  test('signs a service-account assertion that verifies with the public key', async () => {
    const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
    const pem = privateKey.export({ type: 'pkcs8', format: 'pem' }).toString();
    const jwt = await signServiceAccountJwt(
      { projectId: 'p', clientEmail: 'svc@p.iam.gserviceaccount.com', privateKey: pem },
      1_700_000_000,
    );
    const [header, claims, signature] = jwt.split('.');
    const payload = JSON.parse(Buffer.from(claims!, 'base64url').toString());
    expect(payload.iss).toBe('svc@p.iam.gserviceaccount.com');
    expect(payload.exp - payload.iat).toBe(3600);
    const verifier = createVerify('RSA-SHA256');
    verifier.update(`${header}.${claims}`);
    expect(verifier.verify(publicKey, Buffer.from(signature!, 'base64url'))).toBe(true);
  });

  test('sends a ringing call as data only with a short lifetime', () => {
    const message = fcmMessage('tok', {
      title: 'Incoming call',
      body: 'Kofi is calling you.',
      data: { type: 'communication.call', ring: true, callId: 'c1' },
    }).message as Record<string, unknown> & { android: Record<string, unknown> };
    expect(message.notification).toBeUndefined();
    expect(message.data).toEqual({
      type: 'communication.call',
      ring: 'true',
      callId: 'c1',
      title: 'Incoming call',
      body: 'Kofi is calling you.',
    });
    expect(message.android).toEqual({ priority: 'high', ttl: '45s' });
  });
});
