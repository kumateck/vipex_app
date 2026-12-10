import { describe, expect, it } from 'bun:test';
import { resolveNotificationDeepLink } from '@mobile/providers/notification-deep-link';
import { foregroundText, pushData, routeForTarget } from './push-payload';

describe('push payload', () => {
  it('keeps only non-empty string data', () => {
    expect(pushData({ threadId: 't1', channelId: null, count: 2, blank: ' ' })).toEqual({
      threadId: 't1',
    });
    expect(pushData(undefined)).toEqual({});
  });

  it('labels foreground notices', () => {
    expect(foregroundText({ title: 'Ama', body: 'Hi' })).toEqual({ title: 'Ama', message: 'Hi' });
    expect(foregroundText({ type: 'communication.call' }).title).toBe('Incoming call');
    expect(foregroundText({}).message).toBe('Open Chats to see it.');
  });

  it('routes a mention or call to its conversation, a voice channel to its room', () => {
    const thread = routeForTarget(
      resolveNotificationDeepLink({ type: 'communication.mention', threadId: 't1' }),
    );
    expect(thread).toEqual({
      pathname: '/communication/thread/[threadId]',
      params: { threadId: 't1', title: 'Chat Thread', threadType: undefined },
    });
    const voice = routeForTarget(
      resolveNotificationDeepLink({ channelId: 'c1', channelName: 'Ops' }),
    );
    expect(voice?.pathname).toBe('/communication/voice/[channelId]');
    expect(routeForTarget(resolveNotificationDeepLink({}))).toBeNull();
  });
});
