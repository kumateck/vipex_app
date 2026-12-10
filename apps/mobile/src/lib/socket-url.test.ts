import { describe, expect, it } from 'bun:test';
import { hasToken, socketBaseUrl, withoutSecrets, withQuery } from './socket-url';

describe('socket urls', () => {
  it('builds the socket address without a trailing slash', () => {
    expect(socketBaseUrl('https://api.vipex.test/v1')).toBe(
      'wss://api.vipex.test/v1/communication/ws',
    );
    expect(socketBaseUrl('http://10.0.2.2:3000/')).toBe('ws://10.0.2.2:3000/v1/communication/ws');
    expect(socketBaseUrl('ws://host:3000/v1/communication/ws/?token=x')).toBe(
      'ws://host:3000/v1/communication/ws',
    );
    expect(socketBaseUrl('https://host/proxy/v1/communication/ws')).toBe(
      'wss://host/proxy/v1/communication/ws',
    );
    expect(socketBaseUrl('not a url')).toBeNull();
    expect(socketBaseUrl('')).toBeNull();
  });

  it('sets query values and replaces an old token', () => {
    const base = 'ws://h/v1/communication/ws';
    expect(withQuery(base, { token: 'a b' })).toBe(`${base}?token=a%20b`);
    expect(
      withQuery(`${base}?access_token=old&x=1`, { token: 't', channel: 'pickup-queues' }),
    ).toBe(`${base}?x=1&token=t&channel=pickup-queues`);
  });

  it('removes tokens for logs', () => {
    expect(withoutSecrets('ws://h/v1/communication/ws?token=secret&channel=c')).toBe(
      'ws://h/v1/communication/ws?channel=c',
    );
    expect(withoutSecrets('ws://h/x?access_token=s')).toBe('ws://h/x');
    expect(hasToken('ws://h/x?token=s')).toBe(true);
    expect(hasToken('ws://h/x?channel=c')).toBe(false);
  });
});
