import { useEffect, useMemo, useState } from 'react';
import type { CallController } from './use-call-controller';
import { callPhase, callPhaseLabel, elapsedLabel } from '../utils/call-state';
import { stageTiles } from '../utils/stage-tiles';

/** What the call screen shows: tiles, the status line, and a ticking clock once connected. */
export function useCallStage(controller: CallController) {
  const { active, media, participants, currentUserId, endedText } = controller;
  const [now, setNow] = useState(() => Date.now());
  const phase =
    active && currentUserId
      ? callPhase({ call: active.call, currentUserId, mediaConnected: media.connected })
      : 'connecting';
  const connected = phase === 'connected' && !endedText;

  useEffect(() => {
    if (!connected) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [connected]);

  const tiles = useMemo(
    () =>
      stageTiles({
        currentUserId: currentUserId ?? '',
        remoteIds: media.remoteIds,
        participants,
        fallbackName: active?.context.title ?? 'Guest',
        isMuted: media.isMuted,
      }),
    [active?.context.title, currentUserId, media.isMuted, media.remoteIds, participants],
  );

  const startedAt = active?.call.answeredAt ?? active?.call.startedAt ?? null;
  const status =
    endedText ??
    (connected ? (elapsedLabel(startedAt, now) ?? 'Connected') : callPhaseLabel(phase));

  return { phase, status, tiles, connected };
}
