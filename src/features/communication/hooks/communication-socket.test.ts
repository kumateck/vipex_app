import { describe, expect, it, mock } from 'bun:test';
import { dispatchCommunicationSocketEvent } from './communication-socket-dispatch';
import { buildSocketUrls, toSocketBaseUrl } from './communication-socket-url';

describe('communication socket urls', () => {
  it('switches to ws(s) and the socket path', () => {
    expect(toSocketBaseUrl('https://api.example.com/v1')).toBe(
      'wss://api.example.com/v1/communication/ws',
    );
    expect(toSocketBaseUrl('  ')).toBeNull();
  });

  it('deduplicates candidates and adds the token and channel', () => {
    const urls = buildSocketUrls({
      candidates: ['http://a.test,http://a.test', undefined, 'http://b.test'],
      origin: 'http://a.test',
      token: 't',
      pickupQueue: true,
    });
    expect(urls).toEqual([
      'ws://a.test/v1/communication/ws?token=t&channel=pickup-queues',
      'ws://b.test/v1/communication/ws?token=t&channel=pickup-queues',
    ]);
  });
});

describe('communication socket dispatch', () => {
  it('routes call events and ignores malformed frames', () => {
    const onCallUpdated = mock(() => undefined);
    const onCallParticipantsUpdated = mock(() => undefined);
    const options = { onCallUpdated, onCallParticipantsUpdated };
    dispatchCommunicationSocketEvent(
      JSON.stringify({ type: 'communication.call.updated', payload: { id: 'c' } }),
      options,
    );
    dispatchCommunicationSocketEvent(
      JSON.stringify({
        type: 'communication.call.participants.updated',
        payload: { callId: 'c', participants: [] },
      }),
      options,
    );
    dispatchCommunicationSocketEvent('not json', options);
    expect(onCallUpdated).toHaveBeenCalledWith({ id: 'c' });
    expect(onCallParticipantsUpdated).toHaveBeenCalledTimes(1);
  });
});
