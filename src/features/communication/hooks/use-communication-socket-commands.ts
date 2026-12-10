import { useCallback, type RefObject } from 'react';

/** Outbound socket commands. Each returns false (or does nothing) while the socket is closed. */
export function useCommunicationSocketCommands(socketRef: RefObject<WebSocket | null>) {
  const send = useCallback(
    (type: string, payload: Record<string, unknown>) => {
      const socket = socketRef.current;
      if (!socket || socket.readyState !== WebSocket.OPEN) return false;
      socket.send(JSON.stringify({ type, payload }));
      return true;
    },
    [socketRef],
  );

  const setPresence = useCallback(
    (status: 'online' | 'away' | 'busy' | 'offline') => {
      send('communication.presence.set', { status });
    },
    [send],
  );

  const setTyping = useCallback(
    (threadId: string, isTyping: boolean) => {
      const id = threadId.trim();
      if (id) send('communication.typing.set', { threadId: id, isTyping });
    },
    [send],
  );

  const joinCall = useCallback(
    (callId: string, media?: { isMuted: boolean; isVideoOff: boolean }) => {
      const id = callId.trim();
      return id ? send('communication.call.join', { callId: id, ...media }) : false;
    },
    [send],
  );

  const leaveCall = useCallback(
    (callId: string) => {
      const id = callId.trim();
      if (id) send('communication.call.leave', { callId: id });
    },
    [send],
  );

  const setCallMediaState = useCallback(
    (callId: string, payload: { isMuted?: boolean; isVideoOff?: boolean }) => {
      const id = callId.trim();
      if (id) send('communication.call.media.set', { callId: id, ...payload });
    },
    [send],
  );

  const requestCallParticipants = useCallback(
    (callId: string) => {
      const id = callId.trim();
      if (id) send('communication.call.participants.get', { callId: id });
    },
    [send],
  );

  return {
    setPresence,
    setTyping,
    joinCall,
    leaveCall,
    setCallMediaState,
    requestCallParticipants,
  };
}
