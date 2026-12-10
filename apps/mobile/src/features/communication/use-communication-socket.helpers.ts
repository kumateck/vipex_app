import { ENV } from '@mobile/lib/env';
import { socketBaseUrl, withoutSecrets } from '@mobile/lib/socket-url';
import { getApiDebugInfo } from '@mobile/lib/api-base-url';
import { reportMobileErrorToDiscord } from '@mobile/lib/mobile-error-reporter';
import type { CommunicationCallSession, CommunicationMessage } from '@mobile/types/communication';

export type CommunicationSocketEvent =
  | {
      type: 'communication.thread.created';
      payload: { id: string; threadType: string; userId: string };
    }
  | { type: 'communication.message.created'; payload: CommunicationMessage }
  | { type: 'communication.message.updated'; payload: CommunicationMessage }
  | { type: 'communication.call.created'; payload: CommunicationCallSession }
  | { type: 'communication.call.updated'; payload: CommunicationCallSession }
  | {
      type: 'communication.call.participants.updated';
      payload: {
        callId: string;
        participants: Array<{
          userId: string;
          displayName?: string;
          joinedAt: string;
          isMuted: boolean;
          isVideoOff: boolean;
        }>;
      };
    }
  | {
      type: 'communication.typing.updated';
      payload: { threadId: string; userId: string; isTyping: boolean; at: string };
    }
  | {
      type: 'delivery.rider.assigned';
      payload: { riderUserId: string; parcelIds: string[]; assignedAt: string };
    }
  | { type: 'pickup-queue.changed' | 'pickup-queue.assigned' | 'receiver-handover.changed' }
  | { type: 'communication.meeting.updated'; payload: { meetingId: string } }
  | { type: 'communication.meeting.lobby'; payload: { meetingId: string; waiting: number } }
  | { type: 'communication.pong'; payload: { at: string } };

export type UseCommunicationSocketOptions = {
  pickupQueue?: boolean;
  onPickupQueueChanged?: () => void;
  onShelfPickerAssigned?: () => void;
  /** Needs `pickupQueue`; sent to users who can create receiver payments. */
  onReceiverHandoverChanged?: () => void;
  onThreadCreated?: (payload: { id: string; threadType: string; userId: string }) => void;
  onMessageCreated?: (payload: CommunicationMessage) => void;
  /** Edits, deletes, reactions, pins and stars on a message. */
  onMessageUpdated?: (payload: CommunicationMessage) => void;
  onCallCreated?: (payload: CommunicationCallSession) => void;
  /** A meeting you host or were invited to changed (created, edited, started, ended). */
  onMeetingUpdated?: (payload: { meetingId: string }) => void;
  /** Host only: someone is waiting in the meeting lobby. */
  onMeetingLobby?: (payload: { meetingId: string; waiting: number }) => void;
  onCallUpdated?: (payload: CommunicationCallSession) => void;
  onCallParticipantsUpdated?: (payload: {
    callId: string;
    participants: Array<{
      userId: string;
      displayName?: string;
      joinedAt: string;
      isMuted: boolean;
      isVideoOff: boolean;
    }>;
  }) => void;
  onTypingUpdated?: (payload: {
    threadId: string;
    userId: string;
    isTyping: boolean;
    at: string;
  }) => void;
  onRiderAssigned?: (payload: {
    riderUserId: string;
    parcelIds: string[];
    assignedAt: string;
  }) => void;
};

export function sanitizeSocketUrl(raw: string | null | undefined) {
  if (!raw?.trim()) return null;
  return withoutSecrets(raw.trim());
}

export function logMobileSocketError(
  message: string,
  context: Record<string, unknown> = {},
  cause?: unknown,
) {
  const payload: Record<string, unknown> = {
    message,
    at: new Date().toISOString(),
    ...context,
    ...(cause ? { cause } : {}),
  };
  console.warn('[mobile-socket] request failed', payload);
  reportMobileErrorToDiscord({
    source: 'mobile-socket',
    message,
    context: payload,
    cause,
  });
}

export function resolveSocketCandidates() {
  const apiDebug = getApiDebugInfo();
  const baseCandidates = [
    ENV.communicationWsUrl,
    apiDebug.activeApiBaseUrl,
    ...apiDebug.candidates,
    ENV.apiBaseUrl,
  ];
  const normalized = new Set<string>();

  for (const candidate of baseCandidates) {
    if (!candidate) continue;
    for (const segment of candidate.split(',')) {
      const parsed = socketBaseUrl(segment);
      if (!parsed) continue;
      normalized.add(parsed);
    }
  }
  return [...normalized];
}

function previewPayload(input: unknown) {
  return JSON.stringify(
    input,
    (_key, value) =>
      typeof value === 'string' && value.length > 300 ? `${value.slice(0, 300)}...` : value,
    2,
  );
}

function safeInvoke(
  endpointUrl: string | null,
  eventType: string,
  handler: (() => void) | undefined,
) {
  if (!handler) return;
  try {
    handler();
  } catch (handlerError) {
    logMobileSocketError(`${eventType} handler failed`, { endpointUrl, eventType }, handlerError);
  }
}

/** Events the server sends that the mobile app does not use yet; not errors. */
const IGNORED_SERVER_EVENTS = new Set([
  'communication.thread.read',
  'communication.presence.updated',
  'communication.mention',
]);

export function handleSocketMessage(
  options: UseCommunicationSocketOptions,
  endpointUrl: string | null,
  eventData: unknown,
) {
  try {
    const parsed = JSON.parse(String(eventData)) as CommunicationSocketEvent;
    if (parsed.type === 'pickup-queue.assigned')
      return safeInvoke(endpointUrl, parsed.type, options.onShelfPickerAssigned);
    if (parsed.type === 'pickup-queue.changed')
      return safeInvoke(endpointUrl, parsed.type, options.onPickupQueueChanged);
    if (parsed.type === 'receiver-handover.changed')
      return safeInvoke(endpointUrl, parsed.type, options.onReceiverHandoverChanged);
    if (parsed.type === 'communication.thread.created')
      return safeInvoke(endpointUrl, parsed.type, () => options.onThreadCreated?.(parsed.payload));
    if (parsed.type === 'communication.message.created')
      return safeInvoke(endpointUrl, parsed.type, () => options.onMessageCreated?.(parsed.payload));
    if (parsed.type === 'communication.message.updated')
      return safeInvoke(endpointUrl, parsed.type, () => options.onMessageUpdated?.(parsed.payload));
    if (parsed.type === 'communication.meeting.updated')
      return safeInvoke(endpointUrl, parsed.type, () => options.onMeetingUpdated?.(parsed.payload));
    if (parsed.type === 'communication.meeting.lobby')
      return safeInvoke(endpointUrl, parsed.type, () => options.onMeetingLobby?.(parsed.payload));
    if (parsed.type === 'communication.call.created')
      return safeInvoke(endpointUrl, parsed.type, () => options.onCallCreated?.(parsed.payload));
    if (parsed.type === 'communication.call.updated')
      return safeInvoke(endpointUrl, parsed.type, () => options.onCallUpdated?.(parsed.payload));
    if (parsed.type === 'communication.call.participants.updated')
      return safeInvoke(endpointUrl, parsed.type, () =>
        options.onCallParticipantsUpdated?.(parsed.payload),
      );
    if (parsed.type === 'communication.typing.updated')
      return safeInvoke(endpointUrl, parsed.type, () => options.onTypingUpdated?.(parsed.payload));
    if (parsed.type === 'delivery.rider.assigned')
      return safeInvoke(endpointUrl, parsed.type, () => options.onRiderAssigned?.(parsed.payload));
    if (parsed.type === 'communication.pong') return;
    if (IGNORED_SERVER_EVENTS.has((parsed as { type?: string }).type ?? '')) return;
    logMobileSocketError('Unhandled socket event type', {
      endpointUrl,
      eventType: (parsed as { type?: string }).type ?? 'unknown',
      payloadPreview: previewPayload(parsed),
    });
  } catch (parseError) {
    const rawData = String(eventData ?? '');
    logMobileSocketError(
      'Failed to parse socket payload',
      {
        endpointUrl,
        rawPayloadPreview: rawData.length > 400 ? `${rawData.slice(0, 400)}...` : rawData,
      },
      parseError,
    );
  }
}
