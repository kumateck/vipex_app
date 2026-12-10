import { describe, expect, it, mock } from 'bun:test';
import { dispatchCommunicationSocketEvent } from './communication-socket-dispatch';

describe('dispatchCommunicationSocketEvent', () => {
  it('routes message updates and read positions to their callbacks', () => {
    const onMessageUpdated = mock(() => undefined);
    const onThreadRead = mock(() => undefined);
    const options = { onMessageUpdated, onThreadRead };
    dispatchCommunicationSocketEvent(
      JSON.stringify({
        type: 'communication.message.updated',
        payload: { id: 'm1', threadId: 't1' },
      }),
      options,
    );
    const read = { threadId: 't1', userId: 'u2', lastReadMessageAt: '2026-12-06T10:00:00.000Z' };
    dispatchCommunicationSocketEvent(
      JSON.stringify({ type: 'communication.thread.read', payload: read }),
      options,
    );
    expect(onMessageUpdated).toHaveBeenCalledWith({ id: 'm1', threadId: 't1' });
    expect(onThreadRead).toHaveBeenCalledWith(read);
  });

  it('routes meeting changes and lobby requests', () => {
    const onMeetingUpdated = mock(() => undefined);
    const onMeetingLobby = mock(() => undefined);
    const options = { onMeetingUpdated, onMeetingLobby };
    dispatchCommunicationSocketEvent(
      JSON.stringify({ type: 'communication.meeting.updated', payload: { meetingId: 'g1' } }),
      options,
    );
    dispatchCommunicationSocketEvent(
      JSON.stringify({
        type: 'communication.meeting.lobby',
        payload: { meetingId: 'g1', waiting: 2 },
      }),
      options,
    );
    expect(onMeetingUpdated).toHaveBeenCalledWith({ meetingId: 'g1' });
    expect(onMeetingLobby).toHaveBeenCalledWith({ meetingId: 'g1', waiting: 2 });
  });

  it('ignores malformed frames', () => {
    const onMessageUpdated = mock(() => undefined);
    dispatchCommunicationSocketEvent('pong', { onMessageUpdated });
    expect(onMessageUpdated).not.toHaveBeenCalled();
  });
});
