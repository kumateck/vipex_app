import type {
  CommunicationSocketEvent,
  UseCommunicationSocketOptions,
} from './communication-socket.types';

/** Parses one socket frame and routes it to the matching callback. Malformed frames are ignored. */
export function dispatchCommunicationSocketEvent(
  data: unknown,
  options: UseCommunicationSocketOptions,
) {
  let event: CommunicationSocketEvent;
  try {
    event = JSON.parse(String(data)) as CommunicationSocketEvent;
  } catch {
    return;
  }
  switch (event.type) {
    case 'pickup-queue.changed':
      return options.onPickupQueueChanged?.();
    case 'receiver-handover.changed':
      return options.onReceiverHandoverChanged?.();
    case 'communication.thread.created':
      return options.onThreadCreated?.(event.payload);
    case 'communication.message.created':
      return options.onMessageCreated?.(event.payload);
    case 'communication.message.updated':
      return options.onMessageUpdated?.(event.payload);
    case 'communication.thread.read':
      return options.onThreadRead?.(event.payload);
    case 'communication.call.created':
      return options.onCallCreated?.(event.payload);
    case 'communication.call.updated':
      return options.onCallUpdated?.(event.payload);
    case 'communication.call.participants.updated':
      return options.onCallParticipantsUpdated?.(event.payload);
    case 'communication.presence.updated':
      return options.onPresenceUpdated?.(event.payload);
    case 'communication.typing.updated':
      return options.onTypingUpdated?.(event.payload);
    case 'communication.meeting.updated':
      return options.onMeetingUpdated?.(event.payload);
    case 'communication.meeting.lobby':
      return options.onMeetingLobby?.(event.payload);
    default:
      return;
  }
}
