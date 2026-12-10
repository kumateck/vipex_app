import { useCallback, useEffect, useState } from 'react';
import { notifyError } from '@mobile/lib/notify';
import { voicePlayer, type PlayerState } from '../services/voice-player';

/** Playback state for one voice note, from the app-wide player. */
export function useVoicePlayback(url: string) {
  const [state, setState] = useState<PlayerState | null>(null);

  useEffect(
    () =>
      voicePlayer.subscribe((next) => {
        // Only re-render this note when the player is (or just was) about it.
        setState((current) => (next.url === url ? next : current ? null : current));
      }),
    [url],
  );

  const toggle = useCallback(() => {
    voicePlayer.toggle(url).catch((error: unknown) => {
      notifyError('Couldn’t play', error instanceof Error ? error.message : 'Try again.');
    });
  }, [url]);

  return {
    playing: state?.playing ?? false,
    positionMs: state?.positionMs ?? 0,
    durationMs: state?.durationMs ?? 0,
    toggle,
  };
}
