import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { AppText } from '@mobile/components/ui/v2';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { useVoicePlayback } from '../hooks/use-voice-playback';
import { formatVoiceTime, progressOf } from '../utils/voice-note-time';

type Props = {
  url: string;
  /** Length saved with the message; the player's own length is used once it is known. */
  durationSec: number | null;
};

/** Play/pause, a progress bar and the time for a voice note in a bubble. */
export const VoiceNotePlayer = memo(function VoiceNotePlayer({ url, durationSec }: Props) {
  const { theme } = useAppearance();
  const playback = useVoicePlayback(url);
  const totalMs = playback.durationMs > 0 ? playback.durationMs : (durationSec ?? 0) * 1000;
  const progress = progressOf(playback.positionMs, totalMs);
  const shownSec = (playback.positionMs > 0 ? playback.positionMs : totalMs) / 1000;

  return (
    <View style={[styles.wrap, { backgroundColor: theme.colors.cardMuted }]}>
      <Pressable
        onPress={playback.toggle}
        accessibilityRole="button"
        accessibilityLabel={playback.playing ? 'Pause voice note' : 'Play voice note'}
        hitSlop={4}
        style={[styles.button, { backgroundColor: theme.colors.primary }]}
      >
        <Ionicons
          name={playback.playing ? 'pause' : 'play'}
          size={20}
          color={theme.colors.primaryText}
        />
      </Pressable>
      <View style={styles.body}>
        <View
          style={[styles.track, { backgroundColor: theme.colors.border }]}
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }}
        >
          <View
            style={[
              styles.fill,
              { backgroundColor: theme.colors.primary, width: `${progress * 100}%` },
            ]}
          />
        </View>
        <AppText variant="caption1" tone="muted" style={styles.time}>
          {totalMs > 0 || playback.positionMs > 0 ? formatVoiceTime(shownSec) : 'Voice note'}
        </AppText>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 8,
    minWidth: 220,
  },
  button: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { flex: 1, gap: 6 },
  track: { height: 4, borderRadius: 2, overflow: 'hidden' },
  fill: { height: 4, borderRadius: 2 },
  time: { fontVariant: ['tabular-nums'] },
});
