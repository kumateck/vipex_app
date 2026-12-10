import type { NotificationDeepLinkTarget } from '@mobile/providers/notification-deep-link';

/** FCM data values are strings; keep only text values and drop empty ones. */
export function pushData(data: Record<string, unknown> | undefined | null): Record<string, string> {
  const result: Record<string, string> = {};
  if (!data) return result;
  for (const [key, value] of Object.entries(data)) {
    if (typeof value === 'string' && value.trim()) result[key] = value;
  }
  return result;
}

/** Title and body to show while the app is open; falls back to a plain label. */
export function foregroundText(input: {
  title?: string | null;
  body?: string | null;
  type?: string | null;
}): { title: string; message: string } {
  const title =
    input.title?.trim() || (input.type === 'communication.call' ? 'Incoming call' : 'New message');
  return { title, message: input.body?.trim() || 'Open Chats to see it.' };
}

export type PushRoute =
  | {
      pathname: '/communication/thread/[threadId]';
      params: { threadId: string; title: string; threadType?: string };
    }
  | {
      pathname: '/communication/voice/[channelId]';
      params: { channelId: string; name: string; callId?: string };
    };

/** Where a tapped notification opens; null when the payload names nothing to open. */
export function routeForTarget(target: NotificationDeepLinkTarget): PushRoute | null {
  if (!target) return null;
  if (target.kind === 'thread') {
    return {
      pathname: '/communication/thread/[threadId]',
      params: { threadId: target.threadId, title: target.title, threadType: target.threadType },
    };
  }
  return {
    pathname: '/communication/voice/[channelId]',
    params: { channelId: target.channelId, name: target.name, callId: target.callId },
  };
}
