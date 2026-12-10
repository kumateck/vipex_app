import { useEffect, useMemo, useRef, useState } from 'react';
import { useAuthStore } from '@/stores/auth-store';
import { buildSocketUrls } from './communication-socket-url';
import { dispatchCommunicationSocketEvent } from './communication-socket-dispatch';
import type { UseCommunicationSocketOptions } from './communication-socket.types';
import { useCommunicationSocketCommands } from './use-communication-socket-commands';

export type {
  CommunicationCallParticipantPayload,
  CommunicationCallParticipantsPayload,
  CommunicationThreadReadPayload,
  UseCommunicationSocketOptions,
} from './communication-socket.types';

const PING_INTERVAL_MS = 25_000;

export function useCommunicationSocket(options: UseCommunicationSocketOptions = {}) {
  const { enabled = true, pickupQueue = false } = options;
  const token = useAuthStore((state) => state.accessToken);
  const [isConnected, setIsConnected] = useState(false);
  const optionsRef = useRef(options);
  const socketRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    optionsRef.current = options;
  }, [options]);

  const socketUrls = useMemo(() => {
    if (!enabled || !token || typeof window === 'undefined') return null;
    return buildSocketUrls({
      candidates: [
        import.meta.env.VITE_COMMUNICATION_WS_URL,
        import.meta.env.VITE_WS_BASE_URL,
        import.meta.env.VITE_BACKEND_URL,
        import.meta.env.VITE_API_BASE_URL,
        window.location.origin,
      ],
      origin: window.location.origin,
      token,
      pickupQueue,
    });
  }, [enabled, pickupQueue, token]);

  useEffect(() => {
    if (!socketUrls?.length) return;

    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let pingTimer: ReturnType<typeof setInterval> | null = null;
    let stopped = false;
    let socketUrlIndex = 0;
    let hasConnectedAtLeastOnce = false;

    const connect = () => {
      const socketUrl = socketUrls[socketUrlIndex] ?? socketUrls[0];
      if (!socketUrl) return;
      const socket = new WebSocket(socketUrl);
      socketRef.current = socket;
      let opened = false;

      socket.onopen = () => {
        opened = true;
        hasConnectedAtLeastOnce = true;
        setIsConnected(true);
        pingTimer = setInterval(() => {
          if (socket.readyState === WebSocket.OPEN) socket.send('ping');
        }, PING_INTERVAL_MS);
      };

      socket.onmessage = (event) =>
        dispatchCommunicationSocketEvent(event.data, optionsRef.current);

      socket.onclose = () => {
        setIsConnected(false);
        socketRef.current = null;
        if (pingTimer) clearInterval(pingTimer);
        pingTimer = null;
        if (stopped) return;
        // If the socket never opened, try the next configured endpoint first.
        if (!opened && socketUrls.length > 1) {
          socketUrlIndex = (socketUrlIndex + 1) % socketUrls.length;
        }
        reconnectTimer = setTimeout(connect, hasConnectedAtLeastOnce ? 2000 : 800);
      };
    };

    connect();

    return () => {
      stopped = true;
      setIsConnected(false);
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (pingTimer) clearInterval(pingTimer);
      socketRef.current?.close();
      socketRef.current = null;
    };
  }, [socketUrls]);

  const commands = useCommunicationSocketCommands(socketRef);
  return { isConnected, ...commands };
}
